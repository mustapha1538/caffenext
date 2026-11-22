import {z} from 'zod';
import {cartInput} from './cart.js';
import {emailSchema} from './auth.js';
export const moroccanPhone=z.string().trim().max(40).transform(value=>{
  let phone=value.replace(/[\s()-]/g,'');if(phone.startsWith('00'))phone='+'+phone.slice(2);
  if(/^0[5-8]\d{8}$/.test(phone))phone='+212'+phone.slice(1);return phone;
}).refine(value=>/^\+212[5-8]\d{8}$/.test(value),'Indiquez un numéro de téléphone marocain valide.');
export const shippingAddressInput=z.object({name:z.string().trim().min(1).max(100),phone:moroccanPhone,
 addressLine1:z.string().trim().min(5).max(200),addressLine2:z.string().trim().max(200).default(''),
 city:z.string().trim().min(2).max(100),postalCode:z.string().trim().regex(/^(?:\d{5})?$/).default(''),country:z.literal('MA')}).strict();
export const checkoutItems=cartInput.extend({items:cartInput.shape.items.min(1)});
export const createOrderInput=checkoutItems.extend({idempotencyKey:z.string().uuid(),quoteToken:z.string().min(1).max(25000),shippingAddress:shippingAddressInput,contactEmail:z.union([z.literal(''),emailSchema]).default(''),notes:z.string().trim().max(1000).default('')}).strict();
export const orderId=z.string().regex(/^[a-f\d]{24}$/i);
export const orderListInput=z.object({page:z.coerce.number().int().min(1).max(1000).default(1)}).strict();
export const orderUpdateInput=z.object({status:z.enum(['pending','confirmed','processing','shipped','postponed','delivered','cancelled']).optional(),
  markCashCollected:z.literal(true).optional(),expectedVersion:z.number().int().nonnegative(),note:z.string().trim().max(1000).default('')}).strict()
  .refine(value=>(value.status!==undefined)!==(value.markCashCollected===true),'Choisissez une seule action pour la commande.');
export const orderDeleteInput=z.object({expectedVersion:z.number().int().nonnegative(),confirm:z.literal(true)}).strict();
