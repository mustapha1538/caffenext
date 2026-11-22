import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';
import { imageDirectory } from '../config/uploads.js';
import { categoryInput, productInput, objectId } from '../validators/admin-product.js';
import { HttpError } from '../utils/http-error.js';

export async function getAdminProduct(id: string) {
  const product = await Product.findById(objectId.parse(id));
  if (!product) throw new HttpError(404,'Produit introuvable.');
  return product;
}
export async function saveAdminProduct(body: unknown, id?: string) {
  const input = productInput.parse(body);
  const category = await Category.findById(input.category);
  if (!category || (input.status === 'active' && !category.isActive)) throw new HttpError(400,'Choisissez une catégorie active avant de publier.');
  for (const image of input.images) {
    if (image.url.startsWith('/uploads/')) {
      try { await access(join(imageDirectory(), image.url.slice('/uploads/'.length))); }
      catch { throw new HttpError(400,'Une photo est introuvable sur cet ordinateur. Ajoutez-la à nouveau avant d’enregistrer.'); }
    }
  }
  const product = id ? await getAdminProduct(id) : new Product();
  if(id&&input.expectedVersion!==product.__v)throw new HttpError(409,'Ce produit ou son stock a changé. Rechargez la page avant d’enregistrer.');
  const {expectedVersion,...fields}=input;
  product.set({ ...fields,
    discountPriceCentimes: input.discountPriceCentimes ?? undefined,
    weightGrams: input.weightGrams ?? undefined,
    packQuantity: input.packQuantity ?? undefined,
    roast: input.roast ?? undefined,
  });
  // Save the document to run discount/variant consistency hooks. Preserve existing variants.
  return product.save();
}
export async function createCategory(body: unknown) { return Category.create(categoryInput.parse(body)); }
