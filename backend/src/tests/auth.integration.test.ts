import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import { getMongoUri } from '../config/env.js';
import { User } from '../models/user.js';
import { Category } from '../models/category.js';
import { Product } from '../models/product.js';
import { describeDatabaseError } from '../utils/database-error.js';
import { ensureCatalogIndexes } from '../config/catalog-indexes.js';
import sharp from 'sharp';
import { unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Explicit integration command only. Synthetic accounts live in a fresh, uniquely
// named database and never enter the store's caffenext database.
test('Mongo-backed authentication, session lifecycle, CSRF, and admin authorization', { timeout: 120000 }, async () => {
  const databaseName = `cauth_test_${randomBytes(12).toString('hex')}`;
  let server: Server | undefined;
  let createdDatabase = false;
  const testImageRoot = fileURLToPath(new URL(`../../storage/upload-test-${randomBytes(12).toString('hex')}`, import.meta.url));
  const createdImages: string[] = [];
  process.env.UPLOAD_DIR = testImageRoot;
  process.env.SESSION_SECRET = randomBytes(48).toString('hex');
  try {
    try {
      await mongoose.connect(getMongoUri(), { dbName: databaseName, serverSelectionTimeoutMS: 15000,
        autoCreate: false, autoIndex: false });
    } catch (error) { throw new Error(describeDatabaseError(error)); }
    assert.equal(mongoose.connection.name, databaseName);
    // Refuse to use or remove any database with pre-existing collections.
    assert.deepEqual(await mongoose.connection.db!.listCollections().toArray(), []);
    createdDatabase = true;
    await User.createIndexes();
    await ensureCatalogIndexes();
    server = createApp().listen(0, '127.0.0.1');
    await new Promise<void>((resolve, reject) => {
      server!.once('listening', resolve); server!.once('error', reject);
    });
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const base = `http://127.0.0.1:${address.port}`;
    let cookie = '';
    let token = '';
    const request = async (path: string, method = 'GET', body?: unknown, overrides: Record<string, string> = {}) => {
      const headers: Record<string, string> = { cookie, ...overrides };
      if (method !== 'GET') {
        headers['content-type'] ??= 'application/json';
        headers['x-csrf-token'] ??= token;
      }
      const response = await fetch(base + path, { method, headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0]!;
      const payload = response.status === 204 ? null : await response.json();
      return { status: response.status, payload, setCookie };
    };
    const category = await Category.create({ name: 'Fixture tools', slug: 'fixture-tools' });
    const hiddenCategory = await Category.create({ name: 'Hidden fixture', slug: 'hidden-fixture', isActive: false });
    const fixture = { description: 'Synthetic catalog test only', kind: 'accessory', category: category._id,
      status: 'active', images: [{ url: 'https://example.com/fixture.jpg', alt: 'Synthetic test image' }] };
    await Promise.all([
      { ...fixture, name: 'Fixture [58] tamper', slug: 'fixture-tamper', sku: 'FIXTURE-1', priceCentimes: 10000, discountPriceCentimes: 8000, stockQuantity: 2 },
      { ...fixture, name: 'Fixture pitcher', slug: 'fixture-pitcher', sku: 'FIXTURE-2', priceCentimes: 12000, stockQuantity: 0,
        variants: [{ code: 'SMALL', name: 'Small', priceCentimes: 5000, stockQuantity: 3 }] },
      { ...fixture, name: 'Draft fixture', slug: 'fixture-draft', sku: 'FIXTURE-3', priceCentimes: 500, status: 'draft' },
      { ...fixture, name: 'Hidden fixture', slug: 'fixture-hidden', sku: 'FIXTURE-4', priceCentimes: 100, category: hiddenCategory._id },
      { ...fixture, name: 'Capsule fixture', slug: 'fixture-capsules', sku: 'FIXTURE-5', kind: 'capsule', priceCentimes: 3000 },
    ].map(record => new Product(record).save()));
    const catalog = await request('/api/catalog/products?group=accessories&sort=price-asc');
    assert.equal(catalog.status, 200);
    assert.equal(catalog.payload.total, 2);
    assert.deepEqual(catalog.payload.items.map((item: { displayPriceCentimes: number }) => item.displayPriceCentimes), [5000, 8000]);
    assert.equal(catalog.payload.items[0].availableStock, 3);
    assert.equal(catalog.payload.items[0].hasVariants, true);
    assert.equal((await request('/api/catalog/products?group=capsules')).payload.total, 1);
    assert.equal((await request('/api/catalog/products?q=%5B58%5D')).payload.total, 1);
    assert.equal((await request('/api/catalog/products?q=.*')).payload.total, 0);
    assert.equal((await request('/api/catalog/products?limit=1&page=2&group=accessories&sort=price-asc')).payload.items[0].displayPriceCentimes, 8000);
    assert.equal((await request('/api/catalog/products?page=-1')).status, 400);
    assert.equal((await request('/api/catalog/products?group=unknown')).status, 400);
    const csrf = await request('/api/auth/csrf');
    assert.equal(csrf.status, 200);
    token = csrf.payload.csrfToken;
    const tamper=await Product.findOne({sku:'FIXTURE-1'});
    const pitcher=await Product.findOne({sku:'FIXTURE-2'});
    const hidden=await Product.findOne({sku:'FIXTURE-4'});
    assert.ok(tamper&&pitcher&&hidden);
    const detail=await request('/api/catalog/products/fixture-tamper');
    assert.equal(detail.status,200);assert.equal(detail.payload.product.sku,'FIXTURE-1');
    assert.equal('storageId' in detail.payload.product.images[0],false);
    assert.equal(detail.payload.related.some((product:{id:string})=>product.id===tamper._id.toString()),false);
    assert.equal((await request('/api/catalog/products/fixture-draft')).status,404);
    assert.equal((await request('/api/catalog/products/fixture-hidden')).status,404);
    assert.equal((await request('/api/catalog/products/does-not-exist')).status,404);
    const pitcherDetails=(await request('/api/catalog/products/fixture-pitcher')).payload.product;
    const variantId=pitcherDetails.variants[0].id;
    const cartLine={productId:tamper._id.toString(),variantId:null,quantity:1};
    const quote=await request('/api/cart/quote','POST',{items:[cartLine]});
    assert.equal(quote.status,200);assert.equal(quote.payload.subtotalCentimes,8000);assert.equal(quote.payload.hasIssues,false);
    const duplicated=await request('/api/cart/quote','POST',{items:[cartLine,cartLine]});
    assert.equal(duplicated.payload.items.length,1);assert.equal(duplicated.payload.items[0].quantity,2);assert.equal(duplicated.payload.subtotalCentimes,16000);
    const overstock=await request('/api/cart/quote','POST',{items:[{...cartLine,quantity:3}]});
    assert.equal(overstock.payload.hasIssues,true);assert.equal(overstock.payload.subtotalCentimes,0);assert.match(overstock.payload.items[0].issue,/Seulement 2/);
    const variantQuote=await request('/api/cart/quote','POST',{items:[{productId:pitcher._id.toString(),variantId,quantity:2}]});
    assert.equal(variantQuote.payload.subtotalCentimes,10000);assert.equal(variantQuote.payload.items[0].variantName,'Small');
    assert.equal((await request('/api/cart/quote','POST',{items:[{productId:pitcher._id.toString(),variantId:null,quantity:1}]})).payload.hasIssues,true);
    assert.equal((await request('/api/cart/quote','POST',{items:[{...cartLine,variantId}]})).payload.hasIssues,true);
    assert.equal((await request('/api/cart/quote','POST',{items:[{...cartLine,productId:hidden._id.toString()}]})).payload.items[0].name,'Produit indisponible');
    assert.equal((await request('/api/cart/quote','POST',{items:[{...cartLine,productId:'000000000000000000000000'}]})).payload.hasIssues,true);
    assert.equal((await request('/api/cart/quote','POST',{items:[{...cartLine,unitPriceCentimes:1}]})).status,400);
    for(const quantity of [0,-1,1.5,100])assert.equal((await request('/api/cart/quote','POST',{items:[{...cartLine,quantity}]})).status,400);
    assert.equal((await request('/api/cart/quote','POST',{items:[cartLine]}, {'x-csrf-token':''})).status,403);
    tamper.discountPriceCentimes=7000;await tamper.save();
    assert.equal((await request('/api/cart/quote','POST',{items:[cartLine]})).payload.subtotalCentimes,7000);
    tamper.stockQuantity=0;await tamper.save();
    assert.equal((await request('/api/cart/quote','POST',{items:[cartLine]})).payload.hasIssues,true);
    tamper.status='archived';await tamper.save();
    assert.equal((await request('/api/catalog/products/fixture-tamper')).status,404);
    assert.equal((await request('/api/cart/quote','POST',{items:[cartLine]})).payload.items[0].name,'Produit indisponible');
    tamper.status='active';tamper.stockQuantity=2;tamper.discountPriceCentimes=8000;await tamper.save();
    const overflow=await Product.create({name:'Overflow fixture',slug:'overflow-fixture',sku:'OVERFLOW',description:'In-memory test fixture persisted only to test database',kind:'accessory',category:category._id,priceCentimes:Number.MAX_SAFE_INTEGER,stockQuantity:99,status:'active',images:[{url:'https://example.com/test.jpg',alt:'Fixture'}]});
    assert.equal((await request('/api/cart/quote','POST',{items:[{productId:overflow._id.toString(),variantId:null,quantity:2}]})).status,400);
    assert.match(csrf.setCookie!, /HttpOnly/i);
    assert.match(csrf.setCookie!, /SameSite=Lax/i);
    const anonymousCookie = cookie;
    const password = randomBytes(24).toString('hex');
    const passwordHash = await bcrypt.hash(password, 12);
    assert.equal((await request('/api/auth/me')).status, 401);
    assert.equal((await request('/api/admin/access')).status, 401);
    assert.equal((await request('/api/admin/products')).status, 401);
    assert.equal((await request('/api/admin/categories', 'POST', { name:'Forbidden',slug:'forbidden' })).status,401);
    const forbiddenUpload = new FormData(); forbiddenUpload.append('images',new Blob(['invalid fixture'],{type:'image/png'}),'fixture.png');
    assert.equal((await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie,'x-csrf-token':token},body:forbiddenUpload})).status,401);
    // Public registration no longer exists; customers order as guests.
    assert.equal((await request('/api/auth/register', 'POST', { name: 'Synthetic Customer', email: 'customer@example.com', password })).status, 404);
    assert.equal(await User.countDocuments(), 0);
    // Customer-role records (for example from before guest checkout) cannot sign in.
    await User.create({ name: 'Synthetic Customer', email: 'customer@example.com', passwordHash, role: 'customer' });
    const customerLogin = await request('/api/auth/login', 'POST', { email: 'customer@example.com', password });
    assert.equal(customerLogin.status, 401);
    assert.deepEqual(customerLogin.payload, (await request('/api/auth/login', 'POST', { email: 'missing@example.com', password })).payload);
    await User.create({ name: 'Synthetic Admin', email: 'fixture@example.com', passwordHash, role: 'admin' });
    const customer = { email: 'fixture@example.com', password };
    const storedUser = await User.findOne({ email: customer.email });
    assert.ok(storedUser);
    const signedIn = await request('/api/auth/login', 'POST', customer);
    assert.equal(signedIn.status, 200);
    assert.equal(signedIn.payload.user.role, 'admin');
    assert.equal('passwordHash' in signedIn.payload.user, false);
    assert.notEqual(cookie, anonymousCookie);
    const oldToken = token;
    token = signedIn.payload.csrfToken;
    assert.notEqual(token, oldToken);
    assert.equal((await request('/api/auth/me')).payload.user.email, customer.email);
    const incorrect = await request('/api/auth/login', 'POST', { email: customer.email, password: 'incorrect-password-value' });
    const nonexistent = await request('/api/auth/login', 'POST', { email: 'missing@example.com', password: 'incorrect-password-value' });
    assert.equal(incorrect.status, 401);
    assert.equal(nonexistent.status, 401);
    assert.deepEqual(incorrect.payload, nonexistent.payload);
    assert.equal((await request('/api/auth/logout', 'POST', {}, { 'x-csrf-token': oldToken })).status, 403);
    const customerSession = cookie;
    assert.equal((await request('/api/auth/logout', 'POST', {})).status, 204);
    assert.equal((await request('/api/auth/me', 'GET', undefined, { cookie: customerSession })).status, 401);
    token = (await request('/api/auth/csrf')).payload.csrfToken;
    const loggedIn = await request('/api/auth/login', 'POST', { email: customer.email, password: customer.password });
    assert.equal(loggedIn.status, 200);
    token = loggedIn.payload.csrfToken;
    assert.notEqual(cookie, customerSession);
    assert.equal((await request('/api/auth/me', 'GET', undefined, { cookie: cookie + 'tampered' })).status, 401);

    const restarted = createApp().listen(0, '127.0.0.1');
    try {
      await new Promise<void>((resolve, reject) => {
        restarted.once('listening', resolve); restarted.once('error', reject);
      });
      const restartedAddress = restarted.address();
      assert.ok(restartedAddress && typeof restartedAddress !== 'string');
      const persisted = await fetch(`http://127.0.0.1:${restartedAddress.port}/api/auth/me`, { headers: { cookie } });
      assert.equal(persisted.status, 200);
      assert.equal((await persisted.json()).user.email, customer.email);
    } finally { await new Promise<void>(resolve => restarted.close(() => resolve())); }

    assert.equal((await User.collection.indexes()).some(index => index.unique && index.key.email === 1), true);
    const sessionIndexes = await mongoose.connection.db!.collection('sessions').indexes();
    assert.equal(sessionIndexes.some(index => index.expireAfterSeconds === 0), true);

    // Tests mutate fixtures only; no privilege-setting endpoint is exposed.
    storedUser.isActive = false; await storedUser.save();
    assert.equal((await request('/api/auth/me')).status, 401);
    assert.equal((await request('/api/auth/login', 'POST', { email: customer.email, password: customer.password })).status, 401);
    storedUser.isActive = true; storedUser.role = 'admin'; await storedUser.save();
    assert.equal((await request('/api/admin/access')).status, 200);
    assert.equal((await request('/api/admin/products')).status,200);
    const categoryResponse = await request('/api/admin/categories','POST',{name:'Upload fixture category',slug:'upload-fixture'});
    assert.equal(categoryResponse.status,201);
    const imageBuffer = await sharp({ create:{ width:32,height:32,channels:3,background:'#eac568' } }).png().toBuffer();
    const form = new FormData(); form.append('images', new Blob([new Uint8Array(imageBuffer)],{type:'image/png'}),'fixture.png');
    const upload = await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie,'x-csrf-token':token},body:form});
    assert.equal(upload.status,201);
    const uploaded = await upload.json();
    const imageUrl = uploaded.images[0].url as string;
    assert.match(imageUrl,/^\/uploads\/[a-f0-9-]{36}\.webp$/);
    createdImages.push(imageUrl.slice('/uploads/'.length));
    const servedImage = await fetch(base+imageUrl);
    assert.equal(servedImage.status,200);
    assert.match(servedImage.headers.get('content-type')??'',/image\/webp/);
    const metadata = await sharp(Buffer.from(await servedImage.arrayBuffer())).metadata();
    assert.equal(metadata.format,'webp'); assert.equal(metadata.exif,undefined);
    const invalidImage = new FormData(); invalidImage.append('images',new Blob(['not an image'],{type:'image/png'}),'invalid.png');
    assert.equal((await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie,'x-csrf-token':token},body:invalidImage})).status,400);
    const sixPhotos = new FormData();
    for(let index=0;index<6;index++) sixPhotos.append('images',new Blob([new Uint8Array(imageBuffer)],{type:'image/png'}),`fixture-${index}.png`);
    const sixResponse=await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie,'x-csrf-token':token},body:sixPhotos});
    assert.equal(sixResponse.status,201);
    const sixUploaded=await sixResponse.json(); assert.equal(sixUploaded.images.length,6);
    createdImages.push(...sixUploaded.images.map((image:{url:string})=>image.url.slice('/uploads/'.length)));
    const oversized = new FormData();oversized.append('images',new Blob([new Uint8Array(5*1024*1024+1)],{type:'image/png'}),'oversized.png');
    assert.equal((await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie,'x-csrf-token':token},body:oversized})).status,400);
    const absentCsrf = new FormData(); absentCsrf.append('images',new Blob([new Uint8Array(imageBuffer)],{type:'image/png'}),'fixture.png');
    assert.equal((await fetch(base+'/api/admin/uploads',{method:'POST',headers:{cookie},body:absentCsrf})).status,403);
    const productBody = {name:'Uploaded accessory fixture',slug:'uploaded-accessory-fixture',sku:'UPLOAD-FIXTURE',description:'Synthetic upload integration fixture only',kind:'accessory',category:categoryResponse.payload.category._id,priceCentimes:14990,stockQuantity:4,status:'draft',images:[{url:imageUrl,alt:'Synthetic fixture'}]};
    const createdProduct = await request('/api/admin/products','POST',productBody);
    assert.equal(createdProduct.status,201,JSON.stringify(createdProduct.payload));
    const productId = createdProduct.payload.product._id;
    assert.equal((await request('/api/catalog/products?q=Uploaded')).payload.total,0);
    assert.equal((await request('/api/admin/products','POST',productBody)).status,409);
    const published = await request(`/api/admin/products/${productId}`,'PUT',{...productBody,expectedVersion:createdProduct.payload.product.__v,status:'active',discountPriceCentimes:12990});
    assert.equal(published.status,200);
    assert.equal((await request(`/api/admin/products/${productId}`,'PUT',{...productBody,expectedVersion:createdProduct.payload.product.__v,status:'active'})).status,409);
    assert.equal((await request('/api/catalog/products?q=Uploaded')).payload.items[0].displayPriceCentimes,12990);
    assert.equal((await request(`/api/admin/products/${productId}`,'PUT',{...productBody,status:'active',images:[]})).status,400);
    assert.equal((await request(`/api/admin/products/${productId}`,'PUT',{...productBody,category:'000000000000000000000000'})).status,400);
    assert.equal((await request(`/api/admin/products/${productId}/archive`,'POST',{})).status,200);
    assert.equal((await request('/api/catalog/products?q=Uploaded')).payload.total,0);
    assert.equal((await request(`/api/admin/products/${productId}`)).payload.product.status,'archived');
    storedUser.role = 'customer'; await storedUser.save();
    // Demoted accounts are signed out on their next request.
    assert.equal((await request('/api/admin/access')).status, 401);
    assert.equal((await request('/api/admin/products','POST',productBody)).status,401);

    let limited = false;
    for (let index = 0; index < 16; index++) {
      const response = await request('/api/auth/login', 'POST', { email: 'invalid' });
      if (response.status === 429) { limited = true; break; }
    }
    assert.equal(limited, true);
  } finally {
    if (server?.listening) await new Promise<void>(resolve => server!.close(() => resolve()));
    if (createdDatabase && /^cauth_test_[a-f0-9]{24}$/.test(databaseName) && mongoose.connection.name === databaseName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
    await Promise.all(createdImages.map(name => unlink(join(testImageRoot,name))));
    await rmdir(testImageRoot).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
});
