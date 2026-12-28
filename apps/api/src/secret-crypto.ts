import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/** AES-256-GCM envelope. The key must come from outside the database and repository. */
export function encryptSecret(value: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('La clave de cifrado debe tener 32 bytes');
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return ['v1', nonce.toString('base64'), cipher.getAuthTag().toString('base64'), ciphertext.toString('base64')].join(':');
}

export function decryptSecret(envelope: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('La clave de cifrado debe tener 32 bytes');
  const [version, nonce, tag, ciphertext, extra] = envelope.split(':');
  if (version !== 'v1' || !nonce || !tag || ciphertext === undefined || extra !== undefined) throw new Error('Formato de secreto inválido');
  const iv = Buffer.from(nonce, 'base64');
  const authTag = Buffer.from(tag, 'base64');
  if (iv.length !== 12 || authTag.length !== 16) throw new Error('Formato de secreto inválido');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8');
}
