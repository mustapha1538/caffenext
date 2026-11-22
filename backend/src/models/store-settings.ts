import {Schema,model} from 'mongoose';
import {nonNegativeInteger} from './fields.js';
const storeSettingsSchema=new Schema({
  _id:{type:String,default:'store'},checkoutEnabled:{type:Boolean,default:false},
  shippingFeeCentimes:{...nonNegativeInteger,required:true},
  // Delivery is free when the items subtotal reaches this amount (500 DH by default).
  freeShippingFromCentimes:{...nonNegativeInteger,default:50000},
  // Product shown in the home page "Produit promotionnel" section (its URL slug).
  promoProductSlug:{type:String,default:null,maxlength:160},
  // Home page banners (carousel), in display order.
  banners:{type:[new Schema({url:{type:String,required:true,maxlength:500},alt:{type:String,default:'',maxlength:200},link:{type:String,default:'',maxlength:300}},{_id:false,strict:'throw'})],default:[],validate:(items:unknown[])=>items.length<=6},
  country:{type:String,enum:['MA'],default:'MA'},currency:{type:String,enum:['MAD'],default:'MAD'},
  paymentMethod:{type:String,enum:['cod'],default:'cod'},
},{timestamps:true,strict:'throw'});
export const StoreSettings=model('StoreSettings',storeSettingsSchema);
