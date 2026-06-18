import { createCipheriv, createDecipheriv, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY = scryptSync(process.env.ENCRYPTION_KEY || 'default-secret-key-change-me-in-prod', 'salt', 32);

/**
 * Encrypts a string using AES-256-GCM.
 */
export function encrypt(text: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Return IV + AuthTag + EncryptedText
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a string using AES-256-GCM.
 */
export function decrypt(encryptedData: string): string {
  const [ivHex, authTagHex, encryptedText] = encryptedData.split(':');
  
  if (!ivHex || !authTagHex || !encryptedText) {
    throw new Error('Invalid encrypted data format');
  }
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = createDecipheriv(ALGORITHM, KEY, iv);
  
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Signs a payload with HMAC.
 */
export function sign(payload: string): string {
  const hmac = createHmac('sha256', KEY);
  hmac.update(payload);
  const signature = hmac.digest('hex');
  return `${payload}.${signature}`;
}

/**
 * Verifies a payload with HMAC.
 */
export function verify(signedPayload: string): string {
  const lastDotIndex = signedPayload.lastIndexOf('.');
  if (lastDotIndex === -1) {
    throw new Error('Invalid signature format');
  }
  
  const payload = signedPayload.substring(0, lastDotIndex);
  const signature = signedPayload.substring(lastDotIndex + 1);
  
  const hmac = createHmac('sha256', KEY);
  hmac.update(payload);
  const expectedSignature = hmac.digest('hex');
  
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    throw new Error('Invalid signature');
  }
  
  return payload;
}
