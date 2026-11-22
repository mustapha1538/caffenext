// Adds a second batch of De'Longhi parts (2026-11-21) without touching the products already in the shop.
//   node --env-file=.env --import tsx src/scripts/delonghi-add-2.ts <photos-folder>
// Photos are transparent PNGs named P14_1.png, P14_2.png… in <photos-folder>.
// A product whose SKU already exists is skipped, so running it twice adds nothing twice.
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { ensureCatalogIndexes } from '../config/catalog-indexes.js';
import { imageDirectory } from '../config/uploads.js';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';

type Rayon = 'accessories' | 'care';
type Kind = 'accessory' | 'cleaning' | 'spare-part';
interface Item { code: string; rayon: Rayon; kind: Kind; name: string; price: number; text: string }

const brand = 'DeLonghi';
const check = 'Vérifiez la compatibilité avec le modèle de votre machine avant de commander.';
const items: Item[] = [
  { code: 'P14', rayon: 'accessories', kind: 'accessory', price: 799, name: 'Pot à lait DLSC010 pour cafetière DeLonghi Autentica', text: 'Pot à lait LatteCrema DLSC010 pour les cafetières DeLonghi Autentica.' },
  { code: 'P15', rayon: 'care', kind: 'spare-part', price: 129, name: 'Filtre deux tasses pour cafetière expresso DeLonghi', text: 'Filtre Easy Clean deux tasses pour cafetière expresso DeLonghi.' },
  { code: 'P16', rayon: 'accessories', kind: 'accessory', price: 649, name: 'Carafe à lait pour cafetière DeLonghi Magnifica S Cappuccino', text: 'Carafe à lait pour les cafetières DeLonghi Magnifica S Cappuccino.' },
  { code: 'P17', rayon: 'care', kind: 'spare-part', price: 599, name: 'Carte de puissance (SW1.0 230V) pour cafetière DeLonghi Magnifica S', text: 'Carte électronique de puissance SW1.0 230 V pour cafetière DeLonghi Magnifica S.' },
  { code: 'P18', rayon: 'accessories', kind: 'accessory', price: 699, name: 'Pot à lait pour cafetière DeLonghi La Specialista Maestro', text: 'Pot à lait en inox pour les cafetières DeLonghi La Specialista Maestro.' },
  { code: 'P19', rayon: 'accessories', kind: 'accessory', price: 549, name: 'Carafe à lait pour cafetière DeLonghi Magnifica Evo / Start', text: 'Carafe à lait LatteCrema Hot pour les cafetières DeLonghi Magnifica Evo et Magnifica Start.' },
  { code: 'P20', rayon: 'care', kind: 'spare-part', price: 429, name: 'Réservoir à eau pour cafetière DeLonghi Magnifica Evo', text: 'Réservoir d’eau pour les cafetières DeLonghi Magnifica Evo.' },
  { code: 'P21', rayon: 'accessories', kind: 'accessory', price: 789, name: 'Carafe à lait pour cafetière DeLonghi PrimaDonna Soul', text: 'Carafe à lait LatteCrema pour les cafetières DeLonghi PrimaDonna Soul.' },
];

const rayons: Record<Rayon, { name: string; slug: string }> = {
  accessories: { name: 'Accessoires', slug: 'accessoires' },
  care: { name: 'Entretien', slug: 'entretien' },
};
const slugify = (value: string) => value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 110);

async function categoryFor(rayon: Rayon) {
  const info = rayons[rayon];
  const existing = await Category.findOne({ slug: info.slug });
  if (existing) {
    if (!existing.isActive) { existing.isActive = true; await existing.save(); }
    return existing._id;
  }
  return (await Category.create({ name: info.name, slug: info.slug }))._id;
}

async function add(photos: string) {
  const files = await readdir(photos);
  for (const item of items) {
    const sku = `DL-${item.code}`;
    if (await Product.exists({ sku })) { console.log(`Skipped ${item.code}: already in the shop`); continue; }
    const own = files.filter(file => file.startsWith(`${item.code}_`) && file.endsWith('.png')).sort();
    if (!own.length) throw new Error(`No photo for ${item.code}`);
    const images = [];
    for (const [index, file] of own.entries()) {
      const name = `${randomUUID()}.png`;
      await copyFile(join(photos, file), join(imageDirectory(), name));
      images.push({ url: `/uploads/${name}`, alt: index === 0 ? item.name : `${item.name} – photo ${index + 1}` });
    }
    let slug = slugify(item.name);
    for (let n = 2; await Product.exists({ slug }); n++) slug = `${slugify(item.name)}-${n}`;
    await new Product({
      name: item.name, slug, sku, brand, kind: item.kind, category: await categoryFor(item.rayon),
      description: `${item.text} ${check}`, shortDescription: item.text, priceCentimes: item.price * 100,
      stockQuantity: 10, status: 'active', images, isNewArrival: true,
    }).save();
    console.log(`Added ${item.code}: ${item.name} (${images.length} photos, ${item.price} DH)`);
  }
}

const photos = process.argv[2];
if (!photos || !existsSync(photos)) {
  console.error('Usage: node --env-file=.env --import tsx src/scripts/delonghi-add-2.ts <photos-folder>');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    await ensureCatalogIndexes();
    await mkdir(imageDirectory(), { recursive: true });
    // Added in reverse so the first product of the list is the newest.
    items.reverse();
    await add(photos);
  } finally {
    await disconnectDatabase();
  }
}
