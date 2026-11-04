import { Schema, model, type InferSchemaType } from 'mongoose';
import { imageUrlField, nonNegativeInteger, slugField } from './fields.js';

export const categorySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  slug: slugField,
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  imageUrl: imageUrlField,
  parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  isActive: { type: Boolean, default: true },
  sortOrder: { ...nonNegativeInteger, default: 0 },
}, { timestamps: true, strict: 'throw' });

categorySchema.pre('validate', function () {
  if (this.parent?.equals(this._id)) this.invalidate('parent', 'A category cannot be its own parent.');
});
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ parent: 1, isActive: 1, sortOrder: 1 });

export type CategoryData = InferSchemaType<typeof categorySchema>;
export const Category = model('Category', categorySchema);
