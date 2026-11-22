import { z } from 'zod';
import type { HydratedDocument } from 'mongoose';
import { Product, type ProductData } from '../models/product.js';
import { Category } from '../models/category.js';
import { HttpError } from '../utils/http-error.js';

type ProductDocument = HydratedDocument<ProductData>;
export function publicCard(product: ProductDocument) {
  const variants = product.variants;
  const prices = variants.map(variant => variant.discountPriceCentimes ?? variant.priceCentimes);
  return { id:product._id.toString(),name:product.name,slug:product.slug,brand:product.brand,
    shortDescription:product.shortDescription,kind:product.kind,currency:'MAD' as const,
    displayPriceCentimes:prices.length ? Math.min(...prices) : product.discountPriceCentimes ?? product.priceCentimes,
    availableStock:variants.length ? variants.reduce((sum,variant)=>sum+variant.stockQuantity,0) : product.stockQuantity,
    hasVariants:variants.length>0,images:product.images.map(image=>({url:image.url,alt:image.alt})) };
}

export async function productDetails(rawSlug: unknown) {
  const slug = z.string().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).parse(rawSlug);
  const product = await Product.findOne({slug,status:'active'});
  if(!product)throw new HttpError(404,'Ce produit n’est pas disponible.');
  const category = await Category.findOne({_id:product.category,isActive:true});
  if(!category)throw new HttpError(404,'Ce produit n’est pas disponible.');
  const related = await Product.find({category:category._id,status:'active',_id:{$ne:product._id}}).sort({createdAt:-1,_id:-1}).limit(4);
  return { product:{...publicCard(product),description:product.description,sku:product.sku,
    priceCentimes:product.priceCentimes,discountPriceCentimes:product.discountPriceCentimes??null,
    stockQuantity:product.stockQuantity,category:{id:category._id.toString(),name:category.name,slug:category.slug},
    compatibility:product.compatibility,weightGrams:product.weightGrams,packQuantity:product.packQuantity,
    roast:product.roast,origin:product.origin,isDecaf:product.isDecaf,
    specifications:product.specifications.map(spec=>({name:spec.name,value:spec.value})),
    technicalDetails:product.technicalDetails.map(spec=>({name:spec.name,value:spec.value})),
    variants:product.variants.map(variant=>({id:variant._id.toString(),code:variant.code,name:variant.name,
      priceCentimes:variant.priceCentimes,discountPriceCentimes:variant.discountPriceCentimes??null,
      stockQuantity:variant.stockQuantity,attributes:variant.attributes.map(attribute=>({name:attribute.name,value:attribute.value}))})),
  },related:related.map(publicCard)};
}
