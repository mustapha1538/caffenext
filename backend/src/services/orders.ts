import mongoose from 'mongoose';
import {createHash,randomBytes} from 'node:crypto';
import {Order,type OrderDocument} from '../models/order.js';
import {Product} from '../models/product.js';
import type {Request} from 'express';
import {createOrderInput,orderId,orderListInput} from '../validators/checkout.js';
import {quoteCart} from './cart.js';
import {checkoutConfiguration,commercialSnapshot,deliveryFeeFor,verifyCheckoutQuote} from './checkout-quotes.js';
import {HttpError} from '../utils/http-error.js';
export function orderSummary(order:OrderDocument){return {id:order._id.toString(),orderNumber:order.orderNumber,status:order.status,paymentStatus:order.paymentStatus,paymentMethod:order.paymentMethod,currency:order.currency,totalCentimes:order.totalCentimes,itemCount:order.items.reduce((sum,item)=>sum+item.quantity,0),createdAt:order.createdAt,customerName:order.shippingAddress.name,city:order.shippingAddress.city};}
export function orderDetails(order:OrderDocument){return {...orderSummary(order),items:order.items.map(item=>({productId:item.productId.toString(),variantId:item.variantId?.toString()??null,name:item.name,sku:item.sku,slug:item.slug,variantName:item.variantName,image:item.image?{url:item.image.url,alt:item.image.alt}:null,quantity:item.quantity,unitPriceCentimes:item.unitPriceCentimes,lineTotalCentimes:item.lineTotalCentimes})),shippingAddress:{name:order.shippingAddress.name,phone:order.shippingAddress.phone,addressLine1:order.shippingAddress.addressLine1,addressLine2:order.shippingAddress.addressLine2,city:order.shippingAddress.city,postalCode:order.shippingAddress.postalCode,country:order.shippingAddress.country},contactEmail:order.contactEmail,notes:order.notes,subtotalCentimes:order.subtotalCentimes,shippingFeeCentimes:order.shippingFeeCentimes,version:order.__v??0,history:order.history.map(event=>({status:event.status,paymentStatus:event.paymentStatus,at:event.at,note:event.note}))};}
// Guests have no account: orders are tied to a one-way hash of the browser session ID (never the raw ID).
export function sessionSubject(req:Request){return createHash('sha256').update('caffenext-guest-v1:'+req.sessionID).digest('hex');}
export async function customerOrder(id:string,subject:string){const order=await Order.findOne({_id:orderId.parse(id),guestSession:subject});if(!order)throw new HttpError(404,'Commande introuvable.');return orderDetails(order);}
export async function orderByAttempt(key:string,subject:string){const order=await Order.findOne({guestSession:subject,idempotencyKey:key});if(!order)throw new HttpError(404,'Commande introuvable.');return orderDetails(order);}
export async function listOrders(query:unknown){const {page}=orderListInput.parse(query);const filter={};const [orders,total]=await Promise.all([Order.find(filter).sort({createdAt:-1,_id:-1}).skip((page-1)*20).limit(20),Order.countDocuments(filter)]);return {orders:orders.map(orderSummary),total,page,limit:20};}
export async function placeOrder(body:unknown,subject:string){
 const input=createOrderInput.parse(body);
 const requestHash=createHash('sha256').update(JSON.stringify({...input,items:[...input.items].sort((a,b)=>(a.productId+String(a.variantId)).localeCompare(b.productId+String(b.variantId))),subject})).digest('hex');
 function replay(order:OrderDocument){if(order.requestHash!==requestHash)throw new HttpError(409,'Cette commande a déjà été envoyée. Rechargez la page pour la retrouver.');return orderDetails(order);}
 const existing=await Order.findOne({guestSession:subject,idempotencyKey:input.idempotencyKey}).select('+requestHash');if(existing)return {order:replay(existing),replayed:true};
 try{return await mongoose.connection.transaction(async session=>{
   const prior=await Order.findOne({guestSession:subject,idempotencyKey:input.idempotencyKey}).select('+requestHash').session(session);if(prior)return {order:replay(prior),replayed:true};
   const config=await checkoutConfiguration(session);if(!config.enabled||config.shippingFeeCentimes===null)throw new HttpError(503,'La commande en ligne n’est pas disponible. Votre panier reste enregistré.');
   const quote=await quoteCart({items:input.items},session);if(quote.hasIssues)throw new HttpError(409,'Le stock a changé. Vérifiez votre panier avant de commander.');
   const snapshot=commercialSnapshot(quote,deliveryFeeFor(quote.subtotalCentimes,config));verifyCheckoutQuote(input.quoteToken,subject,snapshot);
   const items=[];
   for(const line of quote.items){
     const product=await Product.findOne({_id:line.productId,status:'active'}).session(session);if(!product)throw new HttpError(409,'Un produit n’est plus disponible.');
     const variant=line.variantId?product.variants.find(variant=>variant._id.toString()===line.variantId):undefined;
     const filter:Record<string,unknown>=line.variantId?{_id:product._id,status:'active',variants:{$elemMatch:{_id:line.variantId,stockQuantity:{$gte:line.quantity}}}}:{_id:product._id,status:'active',stockQuantity:{$gte:line.quantity},'variants.0':{$exists:false}};
     const updated=await Product.updateOne(filter,{$inc:line.variantId?{'variants.$.stockQuantity':-line.quantity,__v:1}:{stockQuantity:-line.quantity,__v:1}},{session});
     if(updated.modifiedCount!==1)throw new HttpError(409,'Le stock a changé. Vérifiez votre panier avant de commander.');
     items.push({productId:product._id,variantId:line.variantId,name:product.name,sku:product.sku,slug:product.slug,variantName:variant?.name??null,image:line.image,quantity:line.quantity,unitPriceCentimes:line.unitPriceCentimes,lineTotalCentimes:line.lineTotalCentimes});
   }
   const [order]=await Order.create([{orderNumber:'CN-'+randomBytes(8).toString('hex').toUpperCase(),user:null,guestSession:subject,idempotencyKey:input.idempotencyKey,requestHash,contactEmail:input.contactEmail,shippingAddress:input.shippingAddress,notes:input.notes,items,subtotalCentimes:quote.subtotalCentimes,shippingFeeCentimes:snapshot.shippingFeeCentimes,totalCentimes:snapshot.totalCentimes,currency:'MAD',paymentMethod:'cod',paymentStatus:'unpaid',status:'pending',history:[{status:'pending',paymentStatus:'unpaid',changedBy:null,note:'Commande passée. Paiement en espèces à la livraison.'}]}],{session});
   if(!order)throw new Error('Order was not saved');
   return {order:orderDetails(order),replayed:false};
 },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'},readPreference:'primary'});
 }catch(error){if((error as {code?:number}).code===11000){const prior=await Order.findOne({guestSession:subject,idempotencyKey:input.idempotencyKey}).select('+requestHash');if(prior)return {order:replay(prior),replayed:true};throw new HttpError(409,'La commande n’a pas pu être finalisée. Veuillez réessayer.');}throw error;}
}
