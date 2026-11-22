import { z } from 'zod';
import { StoreSettings } from '../models/store-settings.js';
import { Product } from '../models/product.js';
import { Category } from '../models/category.js';
import { publicCard } from './public-products.js';
import { listProducts } from './catalog.js';
import { HttpError } from '../utils/http-error.js';

// The home page "Produit promotionnel": chosen by the administrator from a product link.
// Without a valid choice, the newest product is shown instead.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const promoInput = z.object({ link: z.string().trim().max(500) }).strict();

// Accepts a full link (http://site/products/slug), a path (/products/slug) or the slug alone.
export function slugFromLink(link: string) {
  const match = /\/products\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(link);
  const slug = (match ? match[1]! : link).toLowerCase();
  return slugPattern.test(slug) ? slug : null;
}

async function activeCard(slug: string) {
  const product = await Product.findOne({ slug, status: 'active' });
  if (!product) return null;
  const category = await Category.findOne({ _id: product.category, isActive: true });
  return category ? publicCard(product) : null;
}

export async function promoProduct() {
  const settings = await StoreSettings.findById('store');
  const chosen = settings?.promoProductSlug ? await activeCard(settings.promoProductSlug) : null;
  if (chosen) return { product: chosen, chosen: true };
  const newest = await listProducts({ limit: 1, sort: 'newest' });
  return { product: newest.items[0] ?? null, chosen: false };
}

export async function adminPromo() {
  const settings = await StoreSettings.findById('store');
  const slug = settings?.promoProductSlug ?? null;
  return { slug, product: slug ? await activeCard(slug) : null, fallback: (await promoProduct()).product };
}

export async function savePromo(body: unknown) {
  const { link } = promoInput.parse(body);
  const settings = await StoreSettings.findById('store');
  if (!settings) throw new HttpError(503, 'Configurez d’abord la boutique (frais de livraison).');
  if (!link) {
    settings.set('promoProductSlug', null);
  } else {
    const slug = slugFromLink(link);
    if (!slug) throw new HttpError(400, 'Collez le lien d’une fiche produit, par exemple http://localhost:5173/products/nom-du-produit.');
    if (!await activeCard(slug)) throw new HttpError(404, 'Ce produit est introuvable ou n’est pas publié. Vérifiez le lien.');
    settings.set('promoProductSlug', slug);
  }
  await settings.save();
  return adminPromo();
}
