import { Product } from '../models/product.js';
import { Category } from '../models/category.js';
export async function ensureCatalogIndexes() {
  // Creates declared indexes without dropping existing indexes or data.
  await Category.createIndexes();
  await Product.createIndexes();
}
