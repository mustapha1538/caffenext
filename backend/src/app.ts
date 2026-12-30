import express from 'express';
import helmet from 'helmet';
import { pingDatabase } from './config/database.js';
import { sessionMiddleware } from './config/session.js';
import { csrfProtection } from './middleware/csrf.js';
import { authRouter } from './routes/auth.js';
import { requireAuth, requireAdmin } from './middleware/auth.js';
import { HttpError } from './utils/http-error.js';
import { ZodError } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { catalogRouter } from './routes/catalog.js';
import { adminProductsRouter } from './routes/admin-products.js';
import { imageDirectory } from './config/uploads.js';
import { MulterError } from 'multer';
import mongoose from 'mongoose';
import { cartRouter } from './routes/cart.js';
import { getBanners } from './services/banners.js';
import { promoProduct } from './services/promo.js';
import {checkoutRouter} from './routes/checkout.js';
import {ordersRouter,adminOrdersRouter} from './routes/orders.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/uploads', express.static(imageDirectory(), { dotfiles:'deny',index:false,immutable:true,maxAge:'1y' }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 120,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Trop de demandes. Réessayez dans un instant.' } }));

  app.get('/api/health', async (_req, res) => {
    try {
      await pingDatabase();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'unavailable', database: 'disconnected' });
    }
  });

  app.use('/api', sessionMiddleware());
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api', csrfProtection());
  app.get('/api/store/promo', async (_req, res) => { res.json(await promoProduct()); });
  app.get('/api/store/banners', async (_req, res) => { res.json({ banners: await getBanners() }); });
  app.use('/api/catalog', catalogRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/checkout',checkoutRouter);
  app.use('/api/orders',ordersRouter);
  app.use('/api/auth', authRouter());
  app.use('/api/admin', adminProductsRouter);
  app.use('/api/admin', adminOrdersRouter);
  app.get('/api/admin/access', requireAuth, requireAdmin, (_req, res) => {
    res.json({ access: 'granted', user: res.locals.user });
  });

  app.use((_req, res) => { res.status(404).json({ error: 'Page introuvable' }); });
  app.use((error: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof HttpError) { res.status(error.status).json({ error: error.message }); return; }
    if(error instanceof mongoose.Error.VersionError){res.status(409).json({error:'Cet élément a été modifié. Rechargez la page avant d’enregistrer.'});return;}
    if (error instanceof MulterError) { res.status(400).json({error:'6 photos maximum, de 5 Mo chacune au plus.'}); return; }
    if (error instanceof mongoose.Error.ValidationError) { res.status(400).json({error:'Le produit n’est pas valide. Vérifiez les prix, le stock, les photos et les variantes.'}); return; }
    if (error instanceof ZodError) { res.status(400).json({ error: req.path.startsWith('/api/catalog') ? 'Filtres de recherche invalides.' : req.path.startsWith('/api/cart') ? 'Articles ou quantités du panier invalides.' : req.path.startsWith('/api/admin/orders') ? 'Action impossible pour cette commande. Rechargez la page et réessayez.' : req.path.startsWith('/api/admin/customers') ? 'Recherche de clients invalide.' : req.path.startsWith('/api/admin/promo') ? 'Lien du produit invalide.' : req.path.startsWith('/api/admin/banners') ? 'Bannières invalides : 6 maximum, et les liens doivent commencer par « / ».' : req.path.startsWith('/api/admin/contact') ? 'Numéro de téléphone ou message invalide.' : req.path.startsWith('/api/admin') ? 'Vérifiez les champs du produit : nom, adresse, référence, catégorie, prix, stock et photos.' : req.path.startsWith('/api/checkout') ? 'Vérifiez vos coordonnées : nom, téléphone, adresse, ville, code postal et e-mail.' : req.path.startsWith('/api/auth/change-password') ? 'Le nouveau mot de passe doit contenir au moins 12 caractères.' : 'Vérifiez l’e-mail et le mot de passe.' }); return; }
    if ((error as { code?: number } | null)?.code === 11000) {
      res.status(409).json({ error: req.path.startsWith('/api/admin') ? 'Cette référence ou cette adresse de page est déjà utilisée. Choisissez une valeur unique.' : 'Un compte existe déjà avec cet e-mail.' }); return;
    }
    const status = (error as { status?: number } | null)?.status;
    res.status(status === 400 || status === 413 ? status : 500)
      .json({ error: status === 400 ? 'Requête invalide.' : status === 413 ? 'Requête trop volumineuse.' : 'Une erreur est survenue. Veuillez réessayer.' });
  });
  return app;
}
