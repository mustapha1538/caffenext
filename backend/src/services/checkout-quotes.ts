import {createHmac,timingSafeEqual} from 'node:crypto';
import type {ClientSession} from 'mongoose';
import {StoreSettings} from '../models/store-settings.js';
import {quoteCart} from './cart.js';
import {checkoutItems} from '../validators/checkout.js';
import {HttpError} from '../utils/http-error.js';
type CartQuote=Awaited<ReturnType<typeof quoteCart>>;
function secret(){const value=process.env.SESSION_SECRET;if(!value||value.length<64)throw new Error('Session secret is missing');return value;}
function signature(payload:string){return createHmac('sha256',secret()).update('caffenext-checkout-v1:'+payload).digest('base64url');}
export function commercialSnapshot(quote:CartQuote,shippingFeeCentimes:number){
 const totalCentimes=quote.subtotalCentimes+shippingFeeCentimes;
 if(!Number.isSafeInteger(totalCentimes))throw new HttpError(400,'Le montant de la commande est trop élevé.');
 return {items:quote.items.map(item=>({productId:item.productId,variantId:item.variantId,quantity:item.quantity,unitPriceCentimes:item.unitPriceCentimes})).sort((a,b)=>(a.productId+String(a.variantId)).localeCompare(b.productId+String(b.variantId))),subtotalCentimes:quote.subtotalCentimes,shippingFeeCentimes,totalCentimes,currency:'MAD',country:'MA',paymentMethod:'cod'};
}
export async function checkoutConfiguration(session:ClientSession|null=null){
 const settings=await StoreSettings.findById('store').session(session);
 return {enabled:settings?.checkoutEnabled??false,shippingFeeCentimes:settings?.shippingFeeCentimes??null,freeShippingFromCentimes:settings?.freeShippingFromCentimes??50000,country:'MA' as const,currency:'MAD' as const,paymentMethod:'cod' as const,whatsappNumber:settings?.whatsappNumber??'212680801027',whatsappMessage:settings?.whatsappMessage??'Bonjour, j’ai une question sur un produit MACHINEXT.'};
}
// Delivery is free once the items subtotal reaches the store threshold.
export function deliveryFeeFor(subtotalCentimes:number,config:{shippingFeeCentimes:number|null,freeShippingFromCentimes:number}){
 if(config.shippingFeeCentimes===null)throw new HttpError(503,'La commande en ligne n’est pas disponible. Votre panier reste enregistré.');
 return config.freeShippingFromCentimes>0&&subtotalCentimes>=config.freeShippingFromCentimes?0:config.shippingFeeCentimes;
}
export async function makeCheckoutQuote(body:unknown,subject:string){
 const input=checkoutItems.parse(body);const config=await checkoutConfiguration();
 if(!config.enabled||config.shippingFeeCentimes===null)throw new HttpError(503,'La commande en ligne n’est pas encore disponible. Votre panier reste enregistré.');
 const quote=await quoteCart(input);
 if(quote.hasIssues)throw new HttpError(409,'Certains articles ne sont plus disponibles ou dépassent le stock. Modifiez votre panier avant de commander.');
 const snapshot=commercialSnapshot(quote,deliveryFeeFor(quote.subtotalCentimes,config));
 const expiresAt=Date.now()+15*60*1000;
 const encoded=Buffer.from(JSON.stringify({subject,expiresAt,snapshot})).toString('base64url');
 return {...quote,...snapshot,items:quote.items,expiresAt,quoteToken:encoded+'.'+signature(encoded)};
}
export function verifyCheckoutQuote(token:string,subject:string,snapshot:ReturnType<typeof commercialSnapshot>){
 const [payload,signed,...rest]=token.split('.');
 const invalid=()=>new HttpError(409,'Les prix ont changé ou ont expiré. Vérifiez le nouveau total avant de commander.');
 if(!payload||!signed||rest.length)throw invalid();
 const expected=signature(payload);
 if(!/^[A-Za-z0-9_-]{43}$/.test(signed)||signed.length!==expected.length||!timingSafeEqual(Buffer.from(signed),Buffer.from(expected)))throw invalid();
 try{const data=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
  if(data.subject!==subject||!Number.isSafeInteger(data.expiresAt)||data.expiresAt<Date.now()||JSON.stringify(data.snapshot)!==JSON.stringify(snapshot))throw invalid();
 }catch{throw invalid();}
}
