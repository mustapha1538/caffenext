import { Schema, model, type InferSchemaType } from 'mongoose';
import { imageUrlField, nonNegativeInteger, slugField } from './fields.js';

const specificationSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  value: { type: String, required: true, trim: true, maxlength: 500 },
}, { _id: false, strict: 'throw' });

const variantSchema = new Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 80 },
  name: { type: String, required: true, trim: true, maxlength: 150 },
  priceCentimes: { ...nonNegativeInteger, required: true },
  discountPriceCentimes: nonNegativeInteger,
  stockQuantity: { ...nonNegativeInteger, required: true },
  attributes: { type: [specificationSchema], default: [] },
}, { strict: 'throw' });

variantSchema.pre('validate', function () {
  if (this.discountPriceCentimes != null && this.discountPriceCentimes >= this.priceCentimes) {
    this.invalidate('discountPriceCentimes', 'Le prix promotionnel doit être inférieur au prix normal.');
  }
});

export const productSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  slug: slugField,
  sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 80 },
  description: { type: String, required: true, trim: true, maxlength: 20000 },
  shortDescription: { type: String, trim: true, maxlength: 500, default: '' },
  kind: { type: String, required: true, enum: ['accessory', 'capsule', 'pod', 'beans', 'ground-coffee', 'machine', 'grinder', 'cleaning', 'spare-part'] },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  brand: { type: String, trim: true, maxlength: 100 },
  currency: { type: String, enum: ['MAD'], default: 'MAD', required: true },
  priceCentimes: { ...nonNegativeInteger, required: true },
  discountPriceCentimes: nonNegativeInteger,
  stockQuantity: { ...nonNegativeInteger, required: true, default: 0 },
  status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft' },
  images: { type: [new Schema({
    url: { ...imageUrlField, required: true },
    alt: { type: String, required: true, trim: true, maxlength: 250 },
    storageId: { type: String, trim: true, maxlength: 300 },
  }, { _id: false, strict: 'throw' })], default: [] },
  specifications: { type: [specificationSchema], default: [] },
  technicalDetails: { type: [specificationSchema], default: [] },
  compatibility: [{ type: String, trim: true, maxlength: 150 }],
  weightGrams: { ...nonNegativeInteger, min: 1 },
  packQuantity: { ...nonNegativeInteger, min: 1 },
  roast: { type: String, enum: ['light', 'medium', 'medium-dark', 'dark'] },
  origin: { type: String, trim: true, maxlength: 150 },
  isDecaf: Boolean,
  isFeatured: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: false },
  variants: { type: [variantSchema], default: [] },
}, { timestamps: true, strict: 'throw', optimisticConcurrency:true });

productSchema.pre('validate', function () {
  if (this.discountPriceCentimes != null && this.discountPriceCentimes >= this.priceCentimes) {
    this.invalidate('discountPriceCentimes', 'Le prix promotionnel doit être inférieur au prix normal.');
  }
  const codes = this.variants.map(variant => variant.code);
  if (new Set(codes).size !== codes.length) this.invalidate('variants', 'Les codes de variante doivent être uniques pour un même produit.');
  // Variant stock is authoritative when variants exist; parent stock must remain zero.
  if (this.variants.length && this.stockQuantity !== 0) {
    this.invalidate('stockQuantity', 'Le stock par variante est réservé aux produits avec variantes.');
  }
  if (this.status === 'active' && !this.images.length) {
    this.invalidate('images', 'Un produit publié doit avoir au moins une photo.');
  }
});

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ sku: 1 }, { unique: true });
productSchema.index({ status: 1, category: 1, priceCentimes: 1 });
productSchema.index({ status: 1, brand: 1, createdAt: -1 });
productSchema.index({ name: 'text', description: 'text', brand: 'text' });

export type ProductData = InferSchemaType<typeof productSchema>;
export const Product = model('Product', productSchema);
