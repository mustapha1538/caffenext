import {Order} from '../models/order.js';
import {StoreSettings} from '../models/store-settings.js';
export async function ensureOrderIndexes(){
  await Order.createIndexes();
  try{await StoreSettings.createCollection();}catch(error){if((error as {code?:number}).code!==48)throw error;}
}
