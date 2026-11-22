import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID,createHmac} from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import type {Server} from 'node:http';
import {createApp} from '../app.js';
import {getMongoUri} from '../config/env.js';
import {ensureCatalogIndexes} from '../config/catalog-indexes.js';
import {ensureOrderIndexes} from '../config/order-indexes.js';
import {User} from '../models/user.js';
import {Product} from '../models/product.js';
import {Category} from '../models/category.js';
import {Order} from '../models/order.js';
import {StoreSettings} from '../models/store-settings.js';
import {describeDatabaseError} from '../utils/database-error.js';
import {imageDirectory} from '../config/uploads.js';
import {mkdir,writeFile,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import type {CartLine} from '../validators/cart.js';

test('Guest COD checkout, transaction rollback, idempotency, last-unit concurrency, order privacy and administration',{timeout:120000},async t=>{
 const dbName=`corder_test_${randomBytes(10).toString('hex')}`;let server:Server|undefined;let ownsDatabase=false;
 process.env.SESSION_SECRET=randomBytes(48).toString('hex');
 try{
  try{await mongoose.connect(getMongoUri(),{dbName,autoIndex:false,autoCreate:false,serverSelectionTimeoutMS:15000});}catch(error){throw new Error(describeDatabaseError(error));}
  assert.equal(mongoose.connection.name,dbName);assert.deepEqual(await mongoose.connection.db!.listCollections().toArray(),[]);ownsDatabase=true;
  await User.createIndexes();await ensureCatalogIndexes();await ensureOrderIndexes();
  await StoreSettings.create({_id:'store',checkoutEnabled:true,shippingFeeCentimes:3000});
  const password='Synthetic-Checkout-Fixture';const passwordHash=await bcrypt.hash(password,12);
  const [admin]=await User.create([{name:'Fixture Admin',email:'admin@example.com',passwordHash,role:'admin'}]);assert.ok(admin);
  const category=await Category.create({name:'Checkout fixture',slug:'checkout-fixture'});
  const base={category:category._id,kind:'accessory',description:'Synthetic fixture in a disposable test database',status:'active',images:[{url:'https://example.com/fixture.jpg',alt:'Test fixture'}],priceCentimes:5000,stockQuantity:10};
  const normal=await new Product({...base,name:'Normal fixture',slug:'normal-fixture',sku:'CHECKOUT-1',discountPriceCentimes:4500}).save();
  const last=await new Product({...base,name:'Last unit',slug:'last-unit',sku:'CHECKOUT-2',stockQuantity:1}).save();
  const variantProduct=await new Product({...base,name:'Variant fixture',slug:'variant-fixture',sku:'CHECKOUT-3',stockQuantity:0,variants:[{code:'SMALL',name:'Small',priceCentimes:4000,stockQuantity:3}]}).save();
  server=createApp().listen(0,'127.0.0.1');await new Promise<void>((resolve,reject)=>{server!.once('listening',resolve);server!.once('error',reject);});
  const address=server.address();assert.ok(address&&typeof address!=='string');const url=`http://127.0.0.1:${address.port}`;
  class Client{
   cookie='';token='';
   async request(path:string,method='GET',body?:unknown){const response=await fetch(url+path,{method,headers:{cookie:this.cookie,...(method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':this.token})},...(body===undefined?{}:{body:JSON.stringify(body)})});const cookie=response.headers.get('set-cookie');if(cookie)this.cookie=cookie.split(';')[0]!;const data=response.status===204?null:await response.json();if(data?.csrfToken)this.token=data.csrfToken;return {status:response.status,data};}
   async guest(){await this.request('/api/auth/csrf');}
   async login(email:string){await this.request('/api/auth/csrf');const result=await this.request('/api/auth/login','POST',{email,password});assert.equal(result.status,200);}
  }
  const first=new Client(),second=new Client(),manager=new Client(),anonymous=new Client();await first.guest();await second.guest();await manager.login(admin.email);await anonymous.guest();
  const line:CartLine={productId:normal._id.toString(),variantId:null,quantity:2};
  const shippingAddress={name:'Synthetic Customer',phone:'0612345678',addressLine1:'10 Test Street',addressLine2:'',city:'Test City',postalCode:'12345',country:'MA'};
  const getQuote=async(client:Client,items=[line])=>{const response=await client.request('/api/checkout/quote','POST',{items});assert.equal(response.status,200,JSON.stringify(response.data));return response.data;};
  // Free delivery from the threshold (default 500 DH): 90 DH pays, and at exactly the threshold it is free.
  assert.equal((await anonymous.request('/api/checkout/config')).data.freeShippingFromCentimes,50000);
  await StoreSettings.updateOne({_id:'store'},{$set:{freeShippingFromCentimes:9000}});
  const freeQuote=await getQuote(first);assert.equal(freeQuote.subtotalCentimes,9000);assert.equal(freeQuote.shippingFeeCentimes,0);assert.equal(freeQuote.totalCentimes,9000);
  await StoreSettings.updateOne({_id:'store'},{$set:{freeShippingFromCentimes:9001}});assert.equal((await getQuote(first)).shippingFeeCentimes,3000);
  await StoreSettings.updateOne({_id:'store'},{$unset:{freeShippingFromCentimes:''}});
  const quote=await getQuote(first);assert.equal(quote.subtotalCentimes,9000);assert.equal(quote.shippingFeeCentimes,3000);assert.equal(quote.totalCentimes,12000);assert.equal(quote.paymentMethod,'cod');
  // No account needed, but a CSRF-backed session is.
  assert.equal((await new Client().request('/api/checkout/quote','POST',{items:[line]})).status,403);
  const makeBody=(quoteToken:string,items=[line])=>({items,quoteToken,idempotencyKey:randomUUID(),shippingAddress,contactEmail:'guest@example.com',notes:'Synthetic test only'});
  assert.equal((await first.request('/api/checkout/orders','POST',{...makeBody(quote.quoteToken),contactEmail:'not-an-email'})).status,400);
  assert.equal((await first.request('/api/checkout/orders','POST',{...makeBody(quote.quoteToken),totalCentimes:1})).status,400);
  assert.equal((await first.request('/api/checkout/orders','POST',{...makeBody(quote.quoteToken),shippingAddress:{...shippingAddress,country:'US'}})).status,400);
  normal.discountPriceCentimes=4000;await normal.save();assert.equal((await first.request('/api/checkout/orders','POST',makeBody(quote.quoteToken))).status,409);normal.discountPriceCentimes=4500;await normal.save();
  await StoreSettings.updateOne({_id:'store'},{$set:{shippingFeeCentimes:3500}});assert.equal((await first.request('/api/checkout/orders','POST',makeBody(quote.quoteToken))).status,409);await StoreSettings.updateOne({_id:'store'},{$set:{shippingFeeCentimes:3000}});
  const decoded=JSON.parse(Buffer.from(quote.quoteToken.split('.')[0],'base64url').toString('utf8'));decoded.expiresAt=Date.now()-1000;const encoded=Buffer.from(JSON.stringify(decoded)).toString('base64url');const expired=encoded+'.'+createHmac('sha256',process.env.SESSION_SECRET).update('caffenext-checkout-v1:'+encoded).digest('base64url');
  assert.equal((await first.request('/api/checkout/orders','POST',makeBody(expired))).status,409);
  assert.equal((await second.request('/api/checkout/orders','POST',makeBody(quote.quoteToken))).status,409);
  const body=makeBody(quote.quoteToken);const duplicate=await Promise.all([first.request('/api/checkout/orders','POST',body),first.request('/api/checkout/orders','POST',body)]);
  assert.deepEqual(duplicate.map(result=>result.status).sort(),[200,201]);assert.equal(duplicate[0]!.data.order.id,duplicate[1]!.data.order.id);
  let order=duplicate[0]!.data.order;assert.equal(order.paymentStatus,'unpaid');assert.equal(order.status,'pending');assert.equal(order.totalCentimes,12000);assert.equal(order.shippingAddress.phone,'+212612345678');
  assert.equal('requestHash' in order,false);assert.equal('idempotencyKey' in order,false);assert.equal((await Product.findById(normal._id))!.stockQuantity,8);assert.equal(await Order.countDocuments(),1);
  assert.equal((await first.request('/api/checkout/orders','POST',{...body,notes:'Changed request'})).status,409);
  assert.equal(order.contactEmail,'guest@example.com');assert.equal(await Order.countDocuments({user:null}),1);
  assert.equal((await first.request(`/api/orders/${order.id}`)).data.order.id,order.id);
  assert.equal((await second.request(`/api/orders/${order.id}`)).status,404);assert.equal((await anonymous.request(`/api/orders/${order.id}`)).status,404);
  assert.equal((await second.request(`/api/orders/by-attempt/${body.idempotencyKey}`)).status,404);
  assert.equal((await first.request(`/api/orders/by-attempt/${body.idempotencyKey}`)).data.order.id,order.id);
  assert.equal((await first.request('/api/orders')).status,404);assert.equal((await manager.request('/api/admin/orders')).data.total,1);
  assert.equal((await first.request(`/api/admin/orders/${order.id}`)).status,401);
  assert.equal((await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{markCashCollected:true,expectedVersion:order.version})).status,409);
  for(const status of ['confirmed','processing','cancelled']){const response=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status,expectedVersion:order.version,note:'Customer-visible synthetic update'});assert.equal(response.status,200,JSON.stringify(response.data));order=response.data.order;}
  assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  assert.equal((await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status:'cancelled',expectedVersion:order.version})).status,200);assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  // Any status can be chosen; leaving "cancelled" takes the items out of stock again.
  order=(await manager.request(`/api/admin/orders/${order.id}`)).data.order;
  let jump=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status:'shipped',expectedVersion:order.version});assert.equal(jump.status,200,JSON.stringify(jump.data));order=jump.data.order;assert.equal((await Product.findById(normal._id))!.stockQuantity,8);
  for(const status of ['confirmed','pending','cancelled']){jump=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status,expectedVersion:order.version});assert.equal(jump.status,200,JSON.stringify(jump.data));order=jump.data.order;}
  assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  // Reactivating a cancelled order takes its items out of stock again.
  order=(await manager.request(`/api/admin/orders/${order.id}`)).data.order;
  let step=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status:'pending',expectedVersion:order.version,note:'Réactivée'});
  assert.equal(step.status,200,JSON.stringify(step.data));order=step.data.order;assert.equal(order.status,'pending');assert.equal((await Product.findById(normal._id))!.stockQuantity,8);
  for(const status of ['postponed','confirmed','postponed']){step=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status,expectedVersion:order.version});assert.equal(step.status,200,JSON.stringify(step.data));order=step.data.order;}
  assert.equal(order.status,'postponed');
  step=await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status:'cancelled',expectedVersion:order.version});assert.equal(step.status,200);order=step.data.order;assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  // Reactivation is refused when stock no longer covers the order.
  await Product.updateOne({_id:normal._id},{$set:{stockQuantity:1}});
  assert.equal((await manager.request(`/api/admin/orders/${order.id}`,'PATCH',{status:'pending',expectedVersion:order.version})).status,409);
  assert.equal((await Product.findById(normal._id))!.stockQuantity,1);await Product.updateOne({_id:normal._id},{$set:{stockQuantity:10}});
  // Permanent deletion: an open order returns its items to stock; a cancelled one does not.
  const deleteQuote=await getQuote(first);const toDelete=(await first.request('/api/checkout/orders','POST',makeBody(deleteQuote.quoteToken))).data.order;assert.equal((await Product.findById(normal._id))!.stockQuantity,8);
  assert.equal((await first.request(`/api/admin/orders/${toDelete.id}`,'DELETE',{expectedVersion:toDelete.version,confirm:true})).status,401);
  assert.equal((await manager.request(`/api/admin/orders/${toDelete.id}`,'DELETE',{expectedVersion:toDelete.version})).status,400);
  assert.equal((await manager.request(`/api/admin/orders/${toDelete.id}`,'DELETE',{expectedVersion:toDelete.version+1,confirm:true})).status,409);
  const removed=await manager.request(`/api/admin/orders/${toDelete.id}`,'DELETE',{expectedVersion:toDelete.version,confirm:true});
  assert.equal(removed.status,200);assert.equal(removed.data.restocked,true);assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  assert.equal((await manager.request(`/api/admin/orders/${toDelete.id}`)).status,404);
  const removedCancelled=await manager.request(`/api/admin/orders/${order.id}`,'DELETE',{expectedVersion:order.version,confirm:true});
  assert.equal(removedCancelled.data.restocked,false);assert.equal((await Product.findById(normal._id))!.stockQuantity,10);
  const lastLine={productId:last._id.toString(),variantId:null,quantity:1};const firstLast=await getQuote(first,[lastLine]);const secondLast=await getQuote(second,[lastLine]);
  const race=await Promise.all([first.request('/api/checkout/orders','POST',makeBody(firstLast.quoteToken,[lastLine])),second.request('/api/checkout/orders','POST',makeBody(secondLast.quoteToken,[lastLine]))]);
  assert.deepEqual(race.map(result=>result.status).sort(),[201,409]);assert.equal((await Product.findById(last._id))!.stockQuantity,0);
  const rollbackQuote=await getQuote(first,[{...line,quantity:1}]);const count=await Order.countDocuments();const stockBefore=(await Product.findById(normal._id))!.stockQuantity;
  const failure=t.mock.method(Order,'create',()=>{throw new Error('Injected test order-write failure');});
  try{assert.equal((await first.request('/api/checkout/orders','POST',makeBody(rollbackQuote.quoteToken,[{...line,quantity:1}]))).status,500);}finally{failure.mock.restore();}
  assert.equal((await Product.findById(normal._id))!.stockQuantity,stockBefore);assert.equal(await Order.countDocuments(),count);
  const variantLine={productId:variantProduct._id.toString(),variantId:variantProduct.variants[0]!._id.toString(),quantity:1};const variantQuote=await getQuote(first,[variantLine]);
  let delivery=(await first.request('/api/checkout/orders','POST',makeBody(variantQuote.quoteToken,[variantLine]))).data.order;assert.ok(delivery);assert.equal((await Product.findById(variantProduct._id))!.variants[0]!.stockQuantity,2);
  for(const status of ['confirmed','processing','shipped','delivered']){const response=await manager.request(`/api/admin/orders/${delivery.id}`,'PATCH',{status,expectedVersion:delivery.version});assert.equal(response.status,200,JSON.stringify(response.data));delivery=response.data.order;}
  // Going back from delivered is allowed.
  for(const status of ['processing','delivered']){const response=await manager.request(`/api/admin/orders/${delivery.id}`,'PATCH',{status,expectedVersion:delivery.version});assert.equal(response.status,200,JSON.stringify(response.data));delivery=response.data.order;}
  const paid=await manager.request(`/api/admin/orders/${delivery.id}`,'PATCH',{markCashCollected:true,expectedVersion:delivery.version,note:'Cash collected in synthetic test'});assert.equal(paid.status,200);assert.equal(paid.data.order.paymentStatus,'paid');
  assert.equal((await manager.request(`/api/admin/orders/${delivery.id}`,'PATCH',{status:'cancelled',expectedVersion:paid.data.order.version})).status,409);
  assert.equal((await manager.request('/api/admin/orders')).status,200);
  assert.equal((await first.request('/api/admin/dashboard')).status,401);
  assert.equal((await first.request('/api/admin/customers')).status,401);
  const customers=(await manager.request('/api/admin/customers')).data;
  assert.equal(customers.total,1);assert.equal(customers.customers[0].phone,'+212612345678');assert.equal(customers.customers[0].orders,await Order.countDocuments());
  assert.equal((await manager.request('/api/admin/customers?q=0612345678')).data.total,1);assert.equal((await manager.request('/api/admin/customers?q=nobody')).data.total,0);
  assert.equal((await manager.request('/api/admin/customers?unknown=1')).status,400);
  // Home page banners: admin only, local uploaded images only, internal links only, 6 maximum.
  const bannerName=`${randomUUID()}.webp`;await mkdir(imageDirectory(),{recursive:true});await writeFile(join(imageDirectory(),bannerName),'synthetic test banner');
  try{
   const banner={url:`/uploads/${bannerName}`,alt:'Promo test',link:'/shop?group=machines'};
   assert.equal((await first.request('/api/admin/banners','PUT',{banners:[banner]})).status,401);
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:[{...banner,link:'https://example.com'}]})).status,400);
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:[{...banner,link:'//example.com'}]})).status,400);
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:[{...banner,url:'https://example.com/a.webp'}]})).status,400);
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:Array(7).fill(banner)})).status,400);
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:[{...banner,url:`/uploads/${randomUUID()}.webp`}]})).status,400);
   const savedBanners=await manager.request('/api/admin/banners','PUT',{banners:[banner,{...banner,link:''}]});assert.equal(savedBanners.status,200,JSON.stringify(savedBanners.data));
   const publicBanners=(await anonymous.request('/api/store/banners')).data.banners;assert.equal(publicBanners.length,2);assert.equal(publicBanners[0].link,'/shop?group=machines');
   assert.equal((await manager.request('/api/admin/banners','PUT',{banners:[]})).status,200);assert.equal((await anonymous.request('/api/store/banners')).data.banners.length,0);
  }finally{await unlink(join(imageDirectory(),bannerName));}
  // Promo product: chosen from a product link; falls back to the newest product.
  assert.equal((await anonymous.request('/api/store/promo')).data.chosen,false);
  assert.equal((await first.request('/api/admin/promo','PUT',{link:'/products/variant-fixture'})).status,401);
  assert.equal((await manager.request('/api/admin/promo','PUT',{link:'https://example.com/products/does-not-exist'})).status,404);
  assert.equal((await manager.request('/api/admin/promo','PUT',{link:'pas un lien !'})).status,400);
  const promoSaved=await manager.request('/api/admin/promo','PUT',{link:'http://localhost:5173/products/variant-fixture?x=1'});assert.equal(promoSaved.status,200,JSON.stringify(promoSaved.data));assert.equal(promoSaved.data.slug,'variant-fixture');
  const promoPublic=(await anonymous.request('/api/store/promo')).data;assert.equal(promoPublic.chosen,true);assert.equal(promoPublic.product.slug,'variant-fixture');
  await Product.updateOne({_id:variantProduct._id},{$set:{status:'draft'}});assert.equal((await anonymous.request('/api/store/promo')).data.chosen,false);await Product.updateOne({_id:variantProduct._id},{$set:{status:'active'}});
  assert.equal((await manager.request('/api/admin/promo','PUT',{link:''})).data.slug,null);
  const dashboard=(await manager.request('/api/admin/dashboard')).data;
  assert.equal(dashboard.revenue.days.length,30);assert.ok(dashboard.revenue.totalCentimes>0);
  assert.equal(dashboard.pending.every((entry:{phone:string})=>entry.phone.startsWith('+212')),true);
  assert.equal(dashboard.bestSellers.length>0,true);assert.equal(dashboard.bestSellers.some((item:{name:string})=>item.name==='Normal fixture'),false);
 }finally{if(server?.listening)await new Promise<void>(resolve=>server!.close(()=>resolve()));if(ownsDatabase&&/^corder_test_[a-f0-9]{20}$/.test(dbName)&&mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
