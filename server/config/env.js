import 'dotenv/config';
import { z } from 'zod';

const booleanFromString = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true';
  }
  return Boolean(val);
}, z.boolean());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_URL: z.string().url(),
  APP_URL: z.string().url(),

  APP_NAME: z.string().min(1).max(120),
  APP_SHORT_NAME: z.string().min(1).max(16),
  APP_SLUG: z.string().min(2).max(32).regex(/^[a-z0-9-]+$/),
  APP_DOMAIN: z.string().min(3),
  APP_VERSION: z.string().default('1.0.0'),

  CORS_ORIGINS: z.string().default(''),
  TIMEZONE: z.string().default('Africa/Nairobi'),
  KEEP_ALIVE_ENABLED: booleanFromString.default(false),
  KEEP_ALIVE_VERBOSE: booleanFromString.default(false),

  MONGODB_URI: z.string().min(1),

  REDIS_ENABLED: booleanFromString.default(true),
  REDIS_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32),
  CAREER_PAYOUT_ENCRYPTION_KEY: z.string().min(32).optional(),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_DOMAIN: z.string().default(''),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  CLOUDINARY_FOLDER_PREFIX: z.string().min(1),

  HDM_API_KEY: z.string().startsWith('hdm_'),
  HDM_API_URL: z.string().url(),
  HDM_FROM_EMAIL: z.string().email(),
  HDM_FROM_NAME: z.string().min(1),
  HDM_SMS_SENDER_ID: z.string().max(11).default(''),
  HDM_EMAIL_ENABLED: booleanFromString.default(false),
  HDM_SMS_ENABLED: booleanFromString.default(false),

  MPESA_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  MPESA_BASE_URL: z.string().url().default('https://sandbox.safaricom.co.ke'),
  MPESA_CONSUMER_KEY: z.string().default(''),
  MPESA_CONSUMER_SECRET: z.string().default(''),
  MPESA_PASSKEY: z.string().default(''),
  MPESA_SHORTCODE: z.string().default(''),
  MPESA_TILL_NUMBER: z.string().default(''),
  MPESA_CALLBACK_URL: z.string().default(''),
  MPESA_TRANSACTION_TYPE: z.enum(['CustomerPayBillOnline', 'CustomerBuyGoodsOnline']).default('CustomerPayBillOnline'),
  MPESA_ALLOWED_IPS: z.string().default(''),

  PAYSTACK_SECRET_KEY: z.string().default(''),
  PAYSTACK_CALLBACK_URL: z.union([z.string().url(), z.literal('')]).default(''),
  PAYSTACK_WEBHOOK_URL: z.union([z.string().url(), z.literal('')]).default(''),

  LIVEKIT_URL: z.string().min(1),
  LIVEKIT_API_KEY: z.string().min(1),
  LIVEKIT_API_SECRET: z.string().min(1),
  LIVEKIT_ROOM_PREFIX: z.string().min(1),

  HEALTH_ACCESS_HASH: z.string().min(6).max(10),

  RATE_LIMIT_AUTH: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_PUBLIC: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_API: z.coerce.number().int().positive().default(120),

  BACKUP_LOCAL_DIR: z.string().default('./backups'),
  BACKUP_STORAGE: z.enum(['cloudinary', 'local']).default('cloudinary'),

  NEXGUARD_BASE_URL: z.string().url().default('https://nexguardapi.hdm.co.ke'),
  NEXGUARD_API_KEY: z.string().min(1),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n');
  console.error(`[env] invalid environment:\n${issues}`);
  process.exit(1);
}

const env = parsed.data;

if (env.NODE_ENV === 'production' && !env.REDIS_ENABLED) {
  console.error('[env] REDIS_ENABLED must be true in production');
  process.exit(1);
}

export const isDev = env.NODE_ENV === 'development';
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

export const corsOrigins = env.CORS_ORIGINS
  ? env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
  : [env.APP_URL];

export const mpesaAllowedIps = env.MPESA_ALLOWED_IPS
  ? env.MPESA_ALLOWED_IPS.split(',').map((s) => s.trim()).filter(Boolean)
  : [];

export default env;