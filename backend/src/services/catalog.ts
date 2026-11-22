import type { PipelineStage } from 'mongoose';
import { Product } from '../models/product.js';
import { catalogGroups, catalogQuery } from '../validators/catalog.js';

export async function listProducts(query: unknown) {
  const input = catalogQuery.parse(query);
  const match: Record<string, unknown> = { status: 'active' };
  if (input.group) match.kind = { $in: catalogGroups[input.group] };
  if (input.featured) match.isFeatured = true;
  if (input.q) {
    const escaped = input.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    match.$or = ['name', 'brand', 'shortDescription'].map(field => ({ [field]: { $regex: escaped, $options: 'i' } }));
  }
  const price = { $ifNull: ['$discountPriceCentimes', '$priceCentimes'] };
  const pipeline: PipelineStage[] = [
    { $match: match },
    { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'categoryRecord' } },
    { $match: { 'categoryRecord.isActive': true } },
    { $addFields: { displayPriceCentimes: { $cond: [ { $gt: [{ $size: '$variants' }, 0] },
      { $min: { $map: { input: '$variants', as: 'variant', in: { $ifNull: ['$$variant.discountPriceCentimes', '$$variant.priceCentimes'] } } } }, price ] },
      availableStock: { $cond: [{ $gt: [{ $size: '$variants' }, 0] }, { $sum: '$variants.stockQuantity' }, '$stockQuantity'] } } },
    { $sort: input.sort === 'newest' ? { createdAt: -1, _id: -1 }
      : input.sort === 'name-asc' ? { name: 1, _id: 1 }
      : { displayPriceCentimes: input.sort === 'price-asc' ? 1 : -1, _id: 1 } },
    { $facet: {
      items: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }, { $project: {
        _id: 0, id: { $toString: '$_id' }, name: 1, slug: 1, brand: 1, shortDescription: 1,
        kind: 1, currency: 1, displayPriceCentimes: 1, availableStock: 1,
        hasVariants: { $gt: [{ $size: '$variants' }, 0] },
        images: { $map: { input: '$images', as: 'image', in: { url: '$$image.url', alt: '$$image.alt' } } },
      } }],
      count: [{ $count: 'total' }],
    } },
  ];
  const aggregation = Product.aggregate(pipeline);
  // A to Z in French order: accents and capitals don't change the order (é sorts with e).
  if (input.sort === 'name-asc') aggregation.collation({ locale: 'fr', strength: 1 });
  const [result] = await aggregation;
  return { items: result?.items ?? [], total: result?.count[0]?.total ?? 0, page: input.page, limit: input.limit };
}
