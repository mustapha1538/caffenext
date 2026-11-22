// Replaces the whole catalogue with the De'Longhi spare parts list (2026-11-18).
//   node --env-file=.env --import tsx src/scripts/delonghi-catalog.ts <photos-folder>
// 1. Saves a backup of every current product (data + photos) in storage/backup-<date>/.
// 2. Deletes every product and its photos.
// 3. Adds the products below. Photos are transparent PNGs named P01_1.png, P01_2.png… in <photos-folder>.
import { copyFile, mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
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
  { code: 'P01', rayon: 'accessories', kind: 'accessory', price: 749, name: 'Carafe à lait pour cafetière Dinamica Plus DeLonghi', text: 'Carafe à lait LatteCrema pour les cafetières DeLonghi Dinamica Plus.' },
  { code: 'P02', rayon: 'care', kind: 'spare-part', price: 199, name: 'Bac à marc pour cafetière DeLonghi', text: 'Bac de récupération du marc de café pour cafetière DeLonghi.' },
  { code: 'P03', rayon: 'care', kind: 'spare-part', price: 199, name: 'Carte de puissance (SW1.1.0 LOW3) pour cafetière DeLonghi', text: 'Carte électronique de puissance SW1.1.0 LOW3 pour cafetière DeLonghi.' },
  { code: 'P04', rayon: 'care', kind: 'spare-part', price: 199, name: 'Grille support tasses pour cafetière DeLonghi', text: 'Grille repose-tasses pour cafetière DeLonghi.' },
  { code: 'P05', rayon: 'care', kind: 'spare-part', price: 399, name: 'Vanne mécanique pour cafetière DeLonghi', text: 'Vanne mécanique de remplacement pour cafetière DeLonghi.' },
  { code: 'P06', rayon: 'accessories', kind: 'accessory', price: 549, name: 'Carafe lait pour cafetière DeLonghi Dinamica / ECAM', text: 'Carafe à lait pour les cafetières DeLonghi Dinamica et ECAM.' },
  { code: 'P07', rayon: 'accessories', kind: 'accessory', price: 599, name: 'Carafe lait pour cafetière DeLonghi Dinamica / ECAM', text: 'Carafe à lait LatteCrema Hot pour les cafetières DeLonghi Dinamica et ECAM.' },
  { code: 'P08', rayon: 'care', kind: 'cleaning', price: 139, name: 'Filtre DLSC002 pour cafetière DeLonghi', text: 'Filtre à eau DLSC002 pour cafetière DeLonghi.' },
  { code: 'P09', rayon: 'care', kind: 'cleaning', price: 99, name: 'Détartrant Decalk mini DeLonghi', text: 'Détartrant EcoDecalk mini 100 ml pour machine à café DeLonghi.' },
  { code: 'P10', rayon: 'care', kind: 'spare-part', price: 499, name: 'Ensemble moulin à café (230V) pour cafetière DeLonghi', text: 'Ensemble moulin à café complet 230 V pour cafetière DeLonghi.' },
  { code: 'P11', rayon: 'care', kind: 'spare-part', price: 499, name: 'Ensemble moulin à café (230V) pour cafetière DeLonghi', text: 'Ensemble de remplacement 230 V pour cafetière.' },
  { code: 'P12', rayon: 'accessories', kind: 'accessory', price: 549, name: 'Carafe à lait noire pour Nespresso Gran Lattissima DeLonghi', text: 'Carafe à lait noire pour les cafetières Nespresso Gran Lattissima DeLonghi.' },
  { code: 'P13', rayon: 'care', kind: 'spare-part', price: 499, name: 'Réservoir pour cafetière PrimaDonna Soul et Aromatic DeLonghi', text: 'Réservoir d’eau pour les cafetières DeLonghi PrimaDonna Soul et PrimaDonna Aromatic.' },
];

const rayons: Record<Rayon, { name: string; slug: string }> = {
  accessories: { name: 'Accessoires', slug: 'accessoires' },
  care: { name: 'Entretien', slug: 'entretien' },
};
const slugify = (value: string) => value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 110);
const uploadFile = (url: string) => join(imageDirectory(), url.slice('/uploads/'.length));

async function categoryFor(rayon: Rayon) {
  const info = rayons[rayon];
  const existing = await Category.findOne({ slug: info.slug });
  if (existing) {
    if (!existing.isActive) { existing.isActive = true; await existing.save(); }
    return existing._id;
  }
  return (await Category.create({ name: info.name, slug: info.slug }))._id;
}

async function backupAndDelete() {
  const products = await Product.find().lean();
  // Date and time in the name, so running it again never overwrites an earlier backup.
  const folder = join(imageDirectory(), '..', `backup-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`);
  if (existsSync(folder)) throw new Error(`Backup folder already exists: ${folder}`);
  await mkdir(join(folder, 'photos'), { recursive: true });
  await writeFile(join(folder, 'products.json'), JSON.stringify(products, null, 2));
  for (const product of products) for (const image of product.images) {
    if (image.url.startsWith('/uploads/') && existsSync(uploadFile(image.url))) await copyFile(uploadFile(image.url), join(folder, 'photos', image.url.slice('/uploads/'.length)));
  }
  console.log(`Backup: ${products.length} products saved in ${folder}`);
  for (const product of products) for (const image of product.images) {
    if (image.url.startsWith('/uploads/')) await unlink(uploadFile(image.url)).catch(() => undefined);
  }
  const removed = await Product.deleteMany({ _id: { $in: products.map(product => product._id) } });
  console.log(`Deleted: ${removed.deletedCount} products and their photos.`);
}

async function add(photos: string) {
  const files = await readdir(photos);
  const used = new Set<string>();
  for (const item of items) {
    const own = files.filter(file => file.startsWith(`${item.code}_`) && file.endsWith('.png')).sort();
    if (!own.length) throw new Error(`No photo for ${item.code}`);
    const images = [];
    for (const [index, file] of own.entries()) {
      const name = `${randomUUID()}.png`;
      await copyFile(join(photos, file), join(imageDirectory(), name));
      images.push({ url: `/uploads/${name}`, alt: index === 0 ? item.name : `${item.name} – photo ${index + 1}` });
    }
    let slug = slugify(item.name);
    for (let n = 2; used.has(slug); n++) slug = `${slugify(item.name)}-${n}`;
    used.add(slug);
    await new Product({
      name: item.name, slug, sku: `DL-${item.code}`, brand, kind: item.kind, category: await categoryFor(item.rayon),
      description: `${item.text} ${check}`, shortDescription: item.text, priceCentimes: item.price * 100,
      stockQuantity: 10, status: 'active', images, isNewArrival: true,
    }).save();
    console.log(`Added ${item.code}: ${item.name} (${images.length} photos, ${item.price} DH)`);
  }
}

const photos = process.argv[2];
if (!photos || !existsSync(photos)) {
  console.error('Usage: node --env-file=.env --import tsx src/scripts/delonghi-catalog.ts <photos-folder>');
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    await ensureCatalogIndexes();
    await mkdir(imageDirectory(), { recursive: true });
    await backupAndDelete();
    // Added in reverse so the first product of the list is the newest.
    items.reverse();
    await add(photos);
  } finally {
    await disconnectDatabase();
  }
}
