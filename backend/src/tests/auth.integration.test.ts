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

// Explicit integration command only. Synthetic accounts live in a fresh, uniquely
// named database and never enter the store's caffenext database.
test('Mongo-backed authentication, session lifecycle, CSRF, and admin authorization', { timeout: 120000 }, async () => {
  const databaseName = `cauth_test_${randomBytes(12).toString('hex')}`;
  let server: Server | undefined;
  let createdDatabase = false;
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
    assert.match(csrf.setCookie!, /HttpOnly/i);
    assert.match(csrf.setCookie!, /SameSite=Lax/i);
    const anonymousCookie = cookie;
    const customer = { name: 'Synthetic Customer', email: 'fixture@example.com', password: randomBytes(24).toString('hex') };
    assert.equal((await request('/api/auth/me')).status, 401);
    assert.equal((await request('/api/admin/access')).status, 401);
    assert.equal((await request('/api/auth/register', 'POST', customer, { 'x-csrf-token': '' })).status, 403);
    assert.equal((await request('/api/auth/register', 'POST', customer, { origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await request('/api/auth/register', 'POST', { ...customer, role: 'admin' })).status, 400);
    assert.equal((await request('/api/auth/register', 'POST', { ...customer, password: 'é'.repeat(37) })).status, 400);
    assert.equal((await request('/api/auth/register', 'POST', null)).status, 400);
    assert.equal(await User.countDocuments(), 0);
    const registration = await request('/api/auth/register', 'POST', customer);
    assert.equal(registration.status, 201);
    assert.equal(registration.payload.user.role, 'customer');
    assert.equal('passwordHash' in registration.payload.user, false);
    assert.notEqual(cookie, anonymousCookie);
    const oldToken = token;
    token = registration.payload.csrfToken;
    assert.notEqual(token, oldToken);
    const storedUser = await User.findOne({ email: customer.email }).select('+passwordHash');
    assert.ok(storedUser);
    assert.notEqual(storedUser.passwordHash, customer.password);
    assert.equal(await bcrypt.compare(customer.password, storedUser.passwordHash), true);
    assert.equal((await request('/api/auth/me')).payload.user.email, customer.email);
    assert.equal((await request('/api/admin/access')).status, 403);
    assert.equal((await request('/api/auth/register', 'POST', { ...customer, email: 'FIXTURE@EXAMPLE.COM' })).status, 409);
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
    storedUser.role = 'customer'; await storedUser.save();
    assert.equal((await request('/api/admin/access')).status, 403);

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
  }
});
