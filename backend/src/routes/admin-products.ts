import { Router } from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';
import { getAdminProduct, saveAdminProduct, createCategory } from '../services/admin-products.js';
import { uploadImages } from '../controllers/uploads.js';
import { getBanners, saveBanners } from '../services/banners.js';
import { adminPromo, savePromo } from '../services/promo.js';
import { getContact, saveContact } from '../services/store-contact.js';

export const adminProductsRouter = Router();
adminProductsRouter.use(requireAuth, requireAdmin);
const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:6,fields:0,parts:6}});
const uploadLimit = rateLimit({ windowMs:60*1000,limit:10,standardHeaders:'draft-8',legacyHeaders:false,
  message:{error:'Trop d’envois de photos. Réessayez dans une minute.'} });
adminProductsRouter.post('/uploads',uploadLimit,upload.array('images',6),uploadImages);
adminProductsRouter.get('/promo',async (_req,res) => { res.json(await adminPromo()); });
adminProductsRouter.put('/promo',async (req,res) => { res.json(await savePromo(req.body)); });
adminProductsRouter.get('/banners',async (_req,res) => { res.json({banners:await getBanners()}); });
adminProductsRouter.put('/banners',async (req,res) => { res.json({banners:await saveBanners(req.body)}); });
adminProductsRouter.get('/contact',async (_req,res) => { res.json(await getContact()); });
adminProductsRouter.put('/contact',async (req,res) => { res.json(await saveContact(req.body)); });
adminProductsRouter.get('/categories',async (_req,res) => { res.json({categories:await Category.find().sort({sortOrder:1,name:1})}); });
adminProductsRouter.post('/categories',async (req,res) => { res.status(201).json({category:await createCategory(req.body)}); });
adminProductsRouter.get('/products',async (req,res) => {
  const query = z.object({page:z.coerce.number().int().min(1).max(1000).default(1)}).strict().parse(req.query);
  const [products,total] = await Promise.all([
    Product.find().sort({updatedAt:-1,_id:-1}).skip((query.page-1)*20).limit(20), Product.countDocuments(),
  ]);
  res.json({products,total,page:query.page,limit:20});
});
adminProductsRouter.get('/products/:id',async (req,res) => { res.json({product:await getAdminProduct(req.params.id as string)}); });
adminProductsRouter.post('/products',async (req,res) => { res.status(201).json({product:await saveAdminProduct(req.body)}); });
adminProductsRouter.put('/products/:id',async (req,res) => { res.json({product:await saveAdminProduct(req.body,req.params.id as string)}); });
adminProductsRouter.post('/products/:id/archive',async (req,res) => {
  const product = await getAdminProduct(req.params.id as string); product.status='archived'; await product.save();
  res.json({product});
});
