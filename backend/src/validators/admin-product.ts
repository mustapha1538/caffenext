import { z } from 'zod';
import { imageUrlField } from '../models/fields.js';
const integer = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Produit ou catégorie introuvable.');
export const slug = z.string().trim().toLowerCase().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const categoryInput = z.object({ name: z.string().trim().min(1).max(100), slug,
  description: z.string().trim().max(2000).default('') }).strict();
export const productInput = z.object({
  expectedVersion:z.number().int().nonnegative().optional(),
  name: z.string().trim().min(1).max(200), slug,
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{0,79}$/),
  description: z.string().trim().min(1).max(20000),
  shortDescription: z.string().trim().max(500).default(''),
  kind: z.enum(['accessory','capsule','pod','beans','ground-coffee','machine','grinder','cleaning','spare-part']),
  category: objectId, brand: z.string().trim().max(100).default(''),
  priceCentimes: integer, discountPriceCentimes: integer.nullable().default(null),
  stockQuantity: integer, status: z.enum(['draft','active','archived']),
  images: z.array(z.object({ url: z.string().max(2048).refine(imageUrlField.validate.validator),
    alt: z.string().trim().min(1).max(250) }).strict()).max(6),
  isFeatured: z.boolean().default(false), isBestSeller: z.boolean().default(false), isNewArrival: z.boolean().default(false),
  compatibility: z.array(z.string().trim().min(1).max(150)).max(20).default([]),
  weightGrams: integer.min(1).nullable().default(null), packQuantity: integer.min(1).nullable().default(null),
  roast: z.enum(['light','medium','medium-dark','dark']).nullable().default(null),
}).strict().superRefine((data, context) => {
  if (data.discountPriceCentimes !== null && data.discountPriceCentimes >= data.priceCentimes) {
    context.addIssue({ code:'custom',path:['discountPriceCentimes'],message:'Le prix promotionnel doit être inférieur au prix normal.' });
  }
  if (data.status === 'active' && !data.images.length) context.addIssue({ code:'custom',path:['images'],message:'Ajoutez au moins une photo avant de publier.' });
});
