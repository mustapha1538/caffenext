import {connectDatabase,disconnectDatabase} from '../config/database.js';
import {ensureOrderIndexes} from '../config/order-indexes.js';
import {StoreSettings} from '../models/store-settings.js';
import {describeDatabaseError} from '../utils/database-error.js';
const args=process.argv.slice(2);
if(args.length!==3||args[0]!=='--delivery-mad'||args[2]!=='--enable-checkout'||!/^\d+(?:\.\d{1,2})?$/.test(args[1]??'')){
 console.error('Usage: npm run store:configure -- --delivery-mad 30 --enable-checkout');process.exitCode=1;
}else{
 const [whole,fraction='']=args[1]!.split('.');const fee=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(!Number.isSafeInteger(fee)){console.error('Delivery fee is too large.');process.exitCode=1;}
 else try{
  await connectDatabase();await ensureOrderIndexes();
  await StoreSettings.findByIdAndUpdate('store',{$set:{checkoutEnabled:true,shippingFeeCentimes:fee,country:'MA',currency:'MAD',paymentMethod:'cod'}},{returnDocument:'after',upsert:true,runValidators:true});
  console.log(`Checkout configured: cash on delivery, anywhere in Morocco, delivery MAD ${(fee/100).toFixed(2)}.`);
 }catch(error){console.error(describeDatabaseError(error));process.exitCode=1;}
 finally{await disconnectDatabase();}
}
