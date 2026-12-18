import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import env from '../config/env.js';

// A dedicated key can be configured; otherwise derive a purpose-specific key from the refresh secret.
const getEncryptionKey = () => createHmac(
  'sha256',
  env.CAREER_PAYOUT_ENCRYPTION_KEY || env.JWT_REFRESH_SECRET,
).update('career-payout-details-v1').digest();

export const encryptCareerPayoutDetails = (details) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encryptedDetails = Buffer.concat([
    cipher.update(JSON.stringify(details), 'utf8'),
    cipher.final(),
  ]);
  return {
    encryptedDetails: encryptedDetails.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
  };
};

export const decryptCareerPayoutDetails = (account) => {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(account.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(account.authTag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(account.encryptedDetails, 'base64')),
    decipher.final(),
  ]).toString('utf8');
  return JSON.parse(plaintext);
};
