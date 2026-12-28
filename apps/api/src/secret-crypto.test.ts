import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes } from 'node:crypto';
import { decryptSecret, encryptSecret } from './secret-crypto';

test('cifra secretos con nonce aleatorio y detecta manipulación', () => {
  const key = randomBytes(32);
  const value = 'valor sintético';
  const one = encryptSecret(value, key);
  const two = encryptSecret(value, key);
  assert.notEqual(one, two);
  assert.ok(!one.includes(value));
  assert.equal(decryptSecret(one, key), value);
  assert.throws(() => decryptSecret(one, randomBytes(32)));
  const parts = one.split(':');
  const bytes = Buffer.from(parts[3], 'base64'); bytes[0] ^= 1; parts[3] = bytes.toString('base64');
  assert.throws(() => decryptSecret(parts.join(':'), key));
  assert.throws(() => encryptSecret(value, Buffer.alloc(31)));
});
