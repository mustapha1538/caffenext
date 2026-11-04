import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';
import { imageDirectory } from '../config/uploads.js';
import { categoryInput, productInput, objectId } from '../validators/admin-product.js';
import { HttpError } from '../utils/http-error.js';

export async function getAdminProduct(id: string) {
  const product = await Product.findById(objectId.parse(id));
  if (!product) throw new HttpError(404,'Product not found.');
  return product;
}
export async function saveAdminProduct(body: unknown, id?: string) {
  const input = productInput.parse(body);
  const category = await Category.findById(input.category);
  if (!category || (input.status === 'active' && !category.isActive)) throw new HttpError(400,'Choose an existing active category before publishing.');
  for (const image of input.images) {
    if (image.url.startsWith('/uploads/')) {
      try { await access(join(imageDirectory(), image.url.slice('/uploads/'.length))); }
      catch { throw new HttpError(400,'An image is missing from this computer. Upload it again before saving.'); }
    }
  }
  const product = id ? await getAdminProduct(id) : new Product();
  product.set({ ...input,
    discountPriceCentimes: input.discountPriceCentimes ?? undefined,
    weightGrams: input.weightGrams ?? undefined,
    packQuantity: input.packQuantity ?? undefined,
    roast: input.roast ?? undefined,
  });
  // Save the document to run discount/variant consistency hooks. Preserve existing variants.
  return product.save();
}
export async function createCategory(body: unknown) { return Category.create(categoryInput.parse(body)); }
