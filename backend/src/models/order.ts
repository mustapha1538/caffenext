import {Schema,model,type HydratedDocument,type InferSchemaType} from 'mongoose';
import {nonNegativeInteger} from './fields.js';
export const orderStatuses=['pending','confirmed','processing','shipped','postponed','delivered','cancelled'] as const;
const lineSchema=new Schema({
  productId:{type:Schema.Types.ObjectId,ref:'Product',required:true},variantId:{type:Schema.Types.ObjectId,default:null},
  name:{type:String,required:true},sku:{type:String,required:true},slug:{type:String,required:true},variantName:{type:String,default:null},
  image:{type:new Schema({url:String,alt:String},{_id:false}),default:null},
  quantity:{...nonNegativeInteger,required:true,min:1,max:99},unitPriceCentimes:{...nonNegativeInteger,required:true},lineTotalCentimes:{...nonNegativeInteger,required:true},
},{_id:false,strict:'throw'});
const addressSchema=new Schema({
  name:{type:String,required:true,maxlength:100},phone:{type:String,required:true,maxlength:20},
  addressLine1:{type:String,required:true,maxlength:200},addressLine2:{type:String,default:'',maxlength:200},
  city:{type:String,required:true,maxlength:100},postalCode:{type:String,default:'',maxlength:5},country:{type:String,enum:['MA'],required:true},
},{_id:false,strict:'throw'});
const historySchema=new Schema({status:{type:String,enum:orderStatuses,required:true},paymentStatus:{type:String,enum:['unpaid','paid'],required:true},
  changedBy:{type:Schema.Types.ObjectId,ref:'User',default:null},at:{type:Date,default:Date.now},note:{type:String,maxlength:1000,default:''}}, {_id:false,strict:'throw'});
export const orderSchema=new Schema({
  orderNumber:{type:String,required:true},user:{type:Schema.Types.ObjectId,ref:'User',default:null},
  // Guest orders: hash of the placing browser session, so only that browser can reopen the order.
  guestSession:{type:String,default:null,select:false},
  idempotencyKey:{type:String,required:true,select:false},requestHash:{type:String,required:true,select:false},
  contactEmail:{type:String,default:'',maxlength:254},shippingAddress:{type:addressSchema,required:true},notes:{type:String,maxlength:1000,default:''},
  items:{type:[lineSchema],required:true,validate:(items:unknown[])=>items.length>0&&items.length<=50},
  subtotalCentimes:{...nonNegativeInteger,required:true},shippingFeeCentimes:{...nonNegativeInteger,required:true},totalCentimes:{...nonNegativeInteger,required:true},
  currency:{type:String,enum:['MAD'],default:'MAD'},paymentMethod:{type:String,enum:['cod'],default:'cod'},
  paymentStatus:{type:String,enum:['unpaid','paid'],default:'unpaid'},status:{type:String,enum:orderStatuses,default:'pending'},
  stockRestored:{type:Boolean,default:false},history:{type:[historySchema],default:[]},
},{timestamps:true,strict:'throw',optimisticConcurrency:true});
orderSchema.index({orderNumber:1},{unique:true});
orderSchema.index({user:1,idempotencyKey:1},{unique:true});
orderSchema.index({guestSession:1,idempotencyKey:1});orderSchema.index({user:1,createdAt:-1});orderSchema.index({status:1,createdAt:-1});
export const Order=model('Order',orderSchema);
export type OrderDocument=HydratedDocument<InferSchemaType<typeof orderSchema>>;
