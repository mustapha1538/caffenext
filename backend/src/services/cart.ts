import { Product } from '../models/product.js';
import { Category } from '../models/category.js';
import { cartInput, type CartLine } from '../validators/cart.js';
import { HttpError } from '../utils/http-error.js';

export async function quoteCart(body:unknown) {
  const parsed=cartInput.parse(body);
  const grouped = new Map<string,CartLine>();
  for(const line of parsed.items) {
    const key=`${line.productId}:${line.variantId??''}`;
    const quantity=(grouped.get(key)?.quantity??0)+line.quantity;
    if(quantity>99)throw new HttpError(400,'Use at most 99 units of the same item.');
    grouped.set(key,{...line,quantity});
  }
  const products=await Product.find({_id:{$in:[...grouped.values()].map(line=>line.productId)},status:'active'});
  const categories=await Category.find({_id:{$in:products.map(product=>product.category)},isActive:true}).select('_id');
  const activeCategories=new Set(categories.map(category=>category._id.toString()));
  const byId=new Map(products.map(product=>[product._id.toString(),product]));
  let subtotalCentimes=0;
  const items=[...grouped.values()].map(line=>{
    const product=byId.get(line.productId);
    const base={...line,name:'Unavailable product',slug:null as string|null,variantName:null as string|null,
      image:null as {url:string;alt:string}|null,unitPriceCentimes:0,stockQuantity:0,lineTotalCentimes:0,issue:null as string|null};
    if(!product||!activeCategories.has(product.category.toString()))return {...base,issue:'This product is no longer available. Remove it from your cart.'};
    base.name=product.name;base.slug=product.slug;
    if(product.images[0])base.image={url:product.images[0].url,alt:product.images[0].alt};
    const variant=line.variantId ? product.variants.find(value=>value._id.toString()===line.variantId) : undefined;
    if(product.variants.length && !variant)return {...base,issue:'This option is no longer available. Choose an option on the product page.'};
    if(!product.variants.length && line.variantId)return {...base,issue:'This product option is no longer available.'};
    base.variantName=variant?.name??null;
    base.unitPriceCentimes=variant ? variant.discountPriceCentimes??variant.priceCentimes : product.discountPriceCentimes??product.priceCentimes;
    base.stockQuantity=variant?.stockQuantity??product.stockQuantity;
    if(line.quantity>base.stockQuantity)return {...base,issue:base.stockQuantity ? `Only ${base.stockQuantity} available. Update the quantity.` : 'Currently out of stock. Remove it or check again later.'};
    base.lineTotalCentimes=base.unitPriceCentimes*line.quantity;
    if(!Number.isSafeInteger(base.lineTotalCentimes)||!Number.isSafeInteger(subtotalCentimes+base.lineTotalCentimes))throw new HttpError(400,'The cart amount is too large. Reduce the quantity.');
    subtotalCentimes+=base.lineTotalCentimes;
    return base;
  });
  return {items,subtotalCentimes,currency:'MAD' as const,hasIssues:items.some(item=>Boolean(item.issue))};
}
