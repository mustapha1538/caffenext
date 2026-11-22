// Demo catalogue to preview a full shop before launch.
//   npm run demo:add     adds 30 demo products (6 per rayon) with generated pictures
//   npm run demo:remove  deletes every demo product (SKU starting with "DEMO-") and its pictures
// Product names, brands and prices were taken from public Moroccan shops (mecafe.ma, orobarista.ma)
// on 2026-11-08. Descriptions are our own; pictures are generated, no third-party photos are used.
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { ensureCatalogIndexes } from '../config/catalog-indexes.js';
import { imageDirectory } from '../config/uploads.js';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';
import { describeDatabaseError } from '../utils/database-error.js';

type Rayon = 'accessories' | 'capsules' | 'coffee' | 'machines' | 'care';
type Kind = 'accessory' | 'capsule' | 'pod' | 'beans' | 'ground-coffee' | 'machine' | 'grinder' | 'cleaning' | 'spare-part';
interface DemoProduct { rayon: Rayon; kind: Kind; name: string; brand: string; price: number; was?: number; text: string; }

const rayons: Record<Rayon, { name: string; slugs: string[]; tone: string }> = {
  accessories: { name: 'Accessoires', slugs: ['accessoires'], tone: '#ead9bd' },
  capsules: { name: 'Capsules', slugs: ['capsules', 'capsule'], tone: '#f2d38a' },
  coffee: { name: 'Cafés', slugs: ['cafes', 'cafe'], tone: '#dfe3d1' },
  machines: { name: 'Machines', slugs: ['machines', 'machine'], tone: '#e3c8b2' },
  care: { name: 'Entretien', slugs: ['entretien'], tone: '#efe5d2' },
};

const demo: DemoProduct[] = [
  // Accessoires
  { rayon: 'accessories', kind: 'accessory', name: 'Tasseur à café 51 mm bleu', brand: 'DeLonghi', price: 399, text: 'Tasseur en métal pour porte-filtre de 51 mm, pour une mouture bien tassée.' },
  { rayon: 'accessories', kind: 'accessory', name: 'Filtre double dose 51 mm', brand: 'DeLonghi', price: 129, text: 'Filtre deux tasses pour porte-filtre de 51 mm.' },
  { rayon: 'accessories', kind: 'accessory', name: 'Bac à marc de café inox 51 mm', brand: 'DeLonghi', price: 299, text: 'Bac en acier inoxydable pour vider facilement le marc de café.' },
  { rayon: 'accessories', kind: 'accessory', name: 'Boîte à café grand format', brand: 'DeLonghi', price: 599, text: 'Boîte de conservation hermétique pour garder votre café frais.' },
  { rayon: 'accessories', kind: 'accessory', name: '4 tasses expresso small', brand: 'Essse Caffè', price: 199, text: 'Lot de 4 petites tasses à expresso.' },
  { rayon: 'accessories', kind: 'accessory', name: 'Porte-capsules boîte en bois', brand: 'Caffitaly', price: 260, text: 'Rangement en bois pour vos capsules, posé sur le plan de travail.' },
  // Capsules
  { rayon: 'capsules', kind: 'capsule', name: 'Capsules Barista Ristretto x10', brand: 'Kimbo', price: 50, text: '10 capsules aluminium compatibles Nespresso Original, goût intense.' },
  { rayon: 'capsules', kind: 'capsule', name: 'Capsules Barista 100% Arabica x10', brand: 'Kimbo', price: 50, text: '10 capsules aluminium compatibles Nespresso Original, 100 % Arabica.' },
  { rayon: 'capsules', kind: 'capsule', name: 'Capsules Barista Napoli x10', brand: 'Kimbo', price: 50, text: '10 capsules aluminium compatibles Nespresso Original, style napolitain.' },
  { rayon: 'capsules', kind: 'capsule', name: 'Capsules Caffitaly Intenso', brand: 'Caffitaly', price: 45, was: 50, text: 'Capsules pour machines Caffitaly, café corsé.' },
  { rayon: 'capsules', kind: 'capsule', name: 'Capsules Monorigine Colombia', brand: 'Caffitaly', price: 55, text: 'Capsules pure origine Colombie pour machines Caffitaly.' },
  { rayon: 'capsules', kind: 'capsule', name: '100 capsules Sistema Espresso Ideale', brand: 'Essse Caffè', price: 699, text: 'Boîte de 100 capsules pour machines Sistema Espresso.' },
  // Cafés
  { rayon: 'coffee', kind: 'beans', name: 'Café en grains Napoléon 1 kg', brand: 'Mécafé', price: 165, text: 'Café en grains torréfié au Maroc, sachet de 1 kg.' },
  { rayon: 'coffee', kind: 'beans', name: 'Café en grains Mil Han 1 kg', brand: 'Mécafé', price: 185, text: 'Mélange en grains, sachet de 1 kg.' },
  { rayon: 'coffee', kind: 'beans', name: 'Café en grains Gusto Forte 1 kg', brand: 'Lavazza', price: 239, text: 'Café en grains au goût fort, paquet de 1 kg.' },
  { rayon: 'coffee', kind: 'beans', name: 'Café en grains Classico 250 g', brand: 'Illy', price: 199, text: 'Café en grains torréfaction classique, boîte de 250 g.' },
  { rayon: 'coffee', kind: 'ground-coffee', name: 'Café moulu Classico 250 g', brand: 'Illy', price: 199, text: 'Café moulu pour expresso, boîte de 250 g.' },
  { rayon: 'coffee', kind: 'ground-coffee', name: 'Café moulu Espresso Napoletano 250 g', brand: 'Kimbo', price: 59, text: 'Café moulu style napolitain, paquet de 250 g.' },
  // Machines
  { rayon: 'machines', kind: 'machine', name: 'Flair Pro 3 noir', brand: 'Flair', price: 4500, text: 'Machine à expresso manuelle à levier, sans électricité.' },
  { rayon: 'machines', kind: 'machine', name: 'Machine à capsules Iris S27', brand: 'Caffitaly', price: 950, was: 1100, text: 'Machine à capsules compacte pour capsules Caffitaly.' },
  { rayon: 'machines', kind: 'machine', name: 'Sensation Roma EA910E10', brand: 'Krups', price: 4999, was: 7499, text: 'Machine automatique avec broyeur intégré.' },
  { rayon: 'machines', kind: 'machine', name: 'VeroCafe Série 2 noir', brand: 'Bosch', price: 5499, text: 'Machine full automatique avec broyeur, pour le café en grains.' },
  { rayon: 'machines', kind: 'grinder', name: 'Moulin à café KG210', brand: 'DeLonghi', price: 699, text: 'Moulin à lames en acier, capacité 90 g.' },
  { rayon: 'machines', kind: 'grinder', name: 'Moulin à café Fast Touch', brand: 'Krups', price: 259, was: 349, text: 'Moulin électrique 200 W, simple et rapide.' },
  // Entretien et pièces
  { rayon: 'care', kind: 'cleaning', name: '10 pastilles nettoyantes', brand: 'Krups', price: 99, text: 'Pastilles de nettoyage pour machines à café automatiques.' },
  { rayon: 'care', kind: 'cleaning', name: 'Détartrant EcoDecalk 500 ml', brand: 'DeLonghi', price: 229, text: 'Détartrant liquide pour prolonger la vie de votre machine.' },
  { rayon: 'care', kind: 'cleaning', name: 'Détartrant liquide 2 x 100 ml', brand: 'Essse Caffè', price: 178, text: 'Deux flacons de détartrant pour machine à café.' },
  { rayon: 'care', kind: 'cleaning', name: 'Détartrant poudre 2 sachets', brand: 'Krups', price: 99, text: 'Détartrant en poudre, deux sachets.' },
  { rayon: 'care', kind: 'cleaning', name: 'Détartrant 250 ml', brand: 'Starwax', price: 130, text: 'Détartrant liquide pour cafetières et machines.' },
  { rayon: 'care', kind: 'spare-part', name: 'Filtre Easy Clean 51 mm', brand: 'DeLonghi', price: 119, text: 'Filtre de remplacement facile à nettoyer, pour porte-filtre de 51 mm.' },
];

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[char]!));
const slugify = (value: string) => value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);

// Simple line drawings in the MACHINEXT style (brown strokes on a soft circle).
const icons: Record<Rayon, string> = {
  accessories: '<rect x="455" y="190" width="90" height="190" rx="45"/><path d="M380 380 H620 V430 H380 Z"/><path d="M400 430 H600 V470 Q600 500 570 500 H430 Q400 500 400 470 Z"/>',
  capsules: '<rect x="360" y="230" width="280" height="44" rx="18"/><path d="M385 274 H615 L580 500 H420 Z"/><path d="M430 340 H570"/>',
  coffee: '<ellipse cx="500" cy="360" rx="130" ry="185" transform="rotate(28 500 360)"/><path d="M455 200 C560 290 440 420 545 520"/>',
  machines: '<rect x="330" y="190" width="340" height="330" rx="34"/><path d="M330 270 H670"/><path d="M470 270 V320 H530 V270"/><path d="M440 400 H560 V450 Q560 480 530 480 H470 Q440 480 440 450 Z"/>',
  care: '<path d="M450 190 H550 V250 Q610 280 610 340 V500 Q610 520 590 520 H410 Q390 520 390 500 V340 Q390 280 450 250 Z"/><path d="M430 380 H570"/><path d="M430 430 H530"/>',
};

async function picture(item: DemoProduct) {
  const tone = rayons[item.rayon].tone;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <rect width="1000" height="1000" fill="#fffdf8"/>
  <circle cx="500" cy="440" r="330" fill="${tone}"/>
  <g transform="translate(500 440) scale(1.35) translate(-500 -355)" fill="none" stroke="#36251d" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">${icons[item.rayon]}</g>
  <text x="500" y="890" text-anchor="middle" font-family="Arial, sans-serif" font-size="64" font-weight="700" letter-spacing="10" fill="#8a5f1a">${escapeXml(item.brand.toUpperCase())}</text>
</svg>`;
  const file = `${randomUUID()}.webp`;
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(join(imageDirectory(), file));
  return `/uploads/${file}`;
}

async function categoryFor(rayon: Rayon) {
  const info = rayons[rayon];
  const existing = await Category.findOne({ slug: { $in: info.slugs } });
  if (existing) {
    if (!existing.isActive) { existing.isActive = true; await existing.save(); }
    return existing._id;
  }
  return (await Category.create({ name: info.name, slug: info.slugs[0] })).id as string;
}

async function add() {
  await ensureCatalogIndexes();
  await mkdir(imageDirectory(), { recursive: true });
  let added = 0, skipped = 0;
  // Added one rayon at a time in rotation, so the newest products mix every rayon.
  const order = demo.map((item, index) => ({ item, index }))
    .sort((a, b) => demo.slice(0, a.index).filter(x => x.rayon === a.item.rayon).length - demo.slice(0, b.index).filter(x => x.rayon === b.item.rayon).length);
  for (const { item, index } of order) {
    const sku = `DEMO-${String(index + 1).padStart(2, '0')}`;
    if (await Product.exists({ sku })) { skipped++; continue; }
    const url = await picture(item);
    const onSale = item.was !== undefined && item.was > item.price;
    try {
      await new Product({
        name: item.name, slug: `${slugify(item.name)}-demo`, sku, brand: item.brand, kind: item.kind,
        category: await categoryFor(item.rayon), description: `${item.text} Produit de démonstration.`,
        shortDescription: item.text, priceCentimes: (onSale ? item.was! : item.price) * 100,
        discountPriceCentimes: onSale ? item.price * 100 : undefined, stockQuantity: 10, status: 'active',
        images: [{ url, alt: `${item.brand} – ${item.name}` }], isNewArrival: true,
      }).save();
      added++;
    } catch (error) {
      await unlink(join(imageDirectory(), url.slice('/uploads/'.length))).catch(() => undefined);
      throw error;
    }
  }
  console.log(`Demo products added: ${added}. Already present: ${skipped}.`);
}

async function remove() {
  const products = await Product.find({ sku: /^DEMO-\d+$/ });
  for (const product of products) {
    for (const image of product.images) {
      if (image.url.startsWith('/uploads/')) await unlink(join(imageDirectory(), image.url.slice('/uploads/'.length))).catch(() => undefined);
    }
  }
  const result = await Product.deleteMany({ _id: { $in: products.map(product => product._id) } });
  console.log(`Demo products removed: ${result.deletedCount}. Your own products were not touched.`);
}

const mode = process.argv[2];
if (mode !== 'add' && mode !== 'remove') {
  console.error('Usage: npm run demo:add  |  npm run demo:remove');
  process.exitCode = 1;
} else {
  try { await connectDatabase(); await (mode === 'add' ? add() : remove()); }
  catch (error) {
    const name = (error as { name?: string }).name;
    console.error(name === 'ValidationError' || name === 'Error' ? (error as Error).message : describeDatabaseError(error));
    process.exitCode = 1;
  }
  finally { await disconnectDatabase(); }
}
