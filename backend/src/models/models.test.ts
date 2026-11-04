import test from 'node:test';
import assert from 'node:assert/strict';
import { Types } from 'mongoose';
import { Category, Product, User } from './index.js';

// Synthetic fixtures exist only in memory. No database connection or writes.
const productData = () => ({ name: 'Validation fixture', slug: 'validation-fixture', sku: 'TEST-001',
  description: 'In-memory validation fixture', kind: 'accessory', category: new Types.ObjectId(),
  priceCentimes: 12990, stockQuantity: 2 });

test('accessory, capsule, and beans metadata validate without database access', async () => {
  await new Product(productData()).validate();
  await new Product({ ...productData(), kind: 'capsule', compatibility: ['Nespresso Original'], packQuantity: 10 }).validate();
  await new Product({ ...productData(), kind: 'beans', weightGrams: 250, roast: 'medium', origin: 'Brazil' }).validate();
});

test('money and stock reject negative, fractional, and unsafe values', async () => {
  for (const field of ['priceCentimes', 'stockQuantity']) {
    for (const value of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
      await assert.rejects(new Product({ ...productData(), [field]: value }).validate());
    }
  }
});

test('discount must be below regular price for products and variants', async () => {
  await new Product({ ...productData(), discountPriceCentimes: 9900 }).validate();
  for (const discountPriceCentimes of [12990, 14000]) {
    await assert.rejects(new Product({ ...productData(), discountPriceCentimes }).validate());
  }
  await assert.rejects(new Product({ ...productData(), stockQuantity: 0, variants: [
    { code: 'SIZE-58', name: '58 mm', priceCentimes: 5000, discountPriceCentimes: 5000, stockQuantity: 1 },
  ] }).validate());
});

test('variant inventory cannot conflict with parent stock or duplicate codes', async () => {
  const variant = { code: 'SIZE-58', name: '58 mm', priceCentimes: 5000, stockQuantity: 1 };
  await new Product({ ...productData(), stockQuantity: 0, variants: [variant] }).validate();
  await assert.rejects(new Product({ ...productData(), variants: [variant] }).validate());
  await assert.rejects(new Product({ ...productData(), stockQuantity: 0, variants: [variant, variant] }).validate());
});

test('active listings require a safe image; drafts may have no images', async () => {
  await assert.rejects(new Product({ ...productData(), status: 'active' }).validate());
  for (const url of ['javascript:alert(1)', 'http://example.com/photo.jpg', 'https://user:secret@example.com/a', '/uploads/../../.env', 'file:///private.jpg']) {
    await assert.rejects(new Product({ ...productData(), images: [{ url, alt: 'Fixture' }] }).validate());
  }
  await new Product({ ...productData(), status: 'active', images: [{ url: 'https://example.com/photo.jpg', alt: 'Fixture' }] }).validate();
});

test('category slug is normalized and self-parenting is rejected', async () => {
  const category = new Category({ name: 'Accessories', slug: 'Accessories' });
  await category.validate();
  assert.equal(category.slug, 'accessories');
  category.parent = category._id;
  await assert.rejects(category.validate());
});

test('users default to customer, normalize email, reject plaintext, and hide hashes', async () => {
  const hash = '$2b$12$' + 'a'.repeat(53);
  const user = new User({ name: 'Fixture', email: ' FIXTURE@EXAMPLE.COM ', passwordHash: hash });
  await user.validate();
  assert.equal(user.email, 'fixture@example.com');
  assert.equal(user.role, 'customer');
  assert.equal(Object.hasOwn(user.toJSON(), 'passwordHash'), false);
  assert.equal(Object.hasOwn(user.toObject(), 'passwordHash'), false);
  assert.equal(userSchemaPasswordSelection(), false);
  await assert.rejects(new User({ name: 'Fixture', email: 'fixture@example.com', passwordHash: 'plaintext' }).validate());
  await assert.rejects(new User({ name: 'Fixture', email: 'invalid', passwordHash: hash }).validate());
});

function userSchemaPasswordSelection() { return User.schema.path('passwordHash').options.select; }
