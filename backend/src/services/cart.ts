import { Product } from '../models/product.js';
import { Category } from '../models/category.js';
import { cartInput, type CartLine } from '../validators/cart.js';
import { HttpError } from '../utils/http-error.js';
import type { ClientSession } from 'mongoose';

export async function quoteCart(body:unknown, session:ClientSession|null=null) {
  const parsed=cartInput.parse(body);
  const grouped = new Map<string,CartLine>();
  for(const line of parsed.items) {
    const key=`${line.productId}:${line.variantId??''}`;
    const quantity=(grouped.get(key)?.quantity??0)+line.quantity;
    if(quantity>99)throw new HttpError(400,'99 unités maximum pour un même article.');
    grouped.set(key,{...line,quantity});
  }
  const products=await Product.find({_id:{$in:[...grouped.values()].map(line=>line.productId)},status:'active'}).session(session);
  const categories=await Category.find({_id:{$in:products.map(product=>product.category)},isActive:true}).select('_id').session(session);
  const activeCategories=new Set(categories.map(category=>category._id.toString()));
  const byId=new Map(products.map(product=>[product._id.toString(),product]));
  let subtotalCentimes=0;
  const items=[...grouped.values()].map(line=>{
    const product=byId.get(line.productId);
    const base={...line,name:'Produit indisponible',slug:null as string|null,variantName:null as string|null,
      image:null as {url:string;alt:string}|null,unitPriceCentimes:0,stockQuantity:0,lineTotalCentimes:0,issue:null as string|null};
    if(!product||!activeCategories.has(product.category.toString()))return {...base,issue:'Ce produit n’est plus disponible. Retirez-le de votre panier.'};
    base.name=product.name;base.slug=product.slug;
    if(product.images[0])base.image={url:product.images[0].url,alt:product.images[0].alt};
    const variant=line.variantId ? product.variants.find(value=>value._id.toString()===line.variantId) : undefined;
    if(product.variants.length && !variant)return {...base,issue:'Cette option n’est plus disponible. Choisissez-en une autre sur la page du produit.'};
    if(!product.variants.length && line.variantId)return {...base,issue:'Cette option du produit n’est plus disponible.'};
    base.variantName=variant?.name??null;
    base.unitPriceCentimes=variant ? variant.discountPriceCentimes??variant.priceCentimes : product.discountPriceCentimes??product.priceCentimes;
    base.stockQuantity=variant?.stockQuantity??product.stockQuantity;
    if(line.quantity>base.stockQuantity)return {...base,issue:base.stockQuantity ? `Seulement ${base.stockQuantity} disponible(s). Modifiez la quantité.` : 'Actuellement épuisé. Retirez-le ou revenez plus tard.'};
    base.lineTotalCentimes=base.unitPriceCentimes*line.quantity;
    if(!Number.isSafeInteger(base.lineTotalCentimes)||!Number.isSafeInteger(subtotalCentimes+base.lineTotalCentimes))throw new HttpError(400,'Le montant du panier est trop élevé. Réduisez la quantité.');
    subtotalCentimes+=base.lineTotalCentimes;
    return base;
  });
  return {items,subtotalCentimes,currency:'MAD' as const,hasIssues:items.some(item=>Boolean(item.issue))};
}
