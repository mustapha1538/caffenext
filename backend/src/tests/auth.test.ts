import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationSchema, loginSchema } from '../validators/auth.js';
import { sessionCookieOptions } from '../config/session.js';

test('registration rejects privilege fields and passwords that bcrypt would truncate', () => {
  const input = { name: 'Fixture', email: 'FIXTURE@EXAMPLE.COM', password: 'long-fixture-password' };
  assert.equal(registrationSchema.parse(input).email, 'fixture@example.com');
  for (const extra of [{ role: 'admin' }, { isActive: true }, { passwordHash: 'injected' }]) {
    assert.equal(registrationSchema.safeParse({ ...input, ...extra }).success, false);
  }
  for (const password of ['short', 'a'.repeat(73), 'é'.repeat(37), 'long-password\0value']) {
    assert.equal(registrationSchema.safeParse({ ...input, password }).success, false);
    assert.equal(loginSchema.safeParse({ email: input.email, password }).success, false);
  }
});

test('production cookies require HTTPS and remain inaccessible to JavaScript', () => {
  const original = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    assert.deepEqual(sessionCookieOptions(), { httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
  } finally {
    if (original === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = original;
  }
});
