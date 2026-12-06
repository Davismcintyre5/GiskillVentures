import School from '../models/School.js';
import SystemSettings from '../models/SystemSettings.js';
import env from './env.js';
import logger from '../utils/logger.js';

let schoolCache = null;
let settingsCache = null;
let lastLoadedAt = 0;

const TTL_MS = 5 * 60 * 1000;

const bootstrapDefaults = () => ({
  name: process.env.APP_NAME || 'Placeholder School',
  shortName: process.env.APP_SHORT_NAME || 'PS',
  logoUrl: '',
  primaryColor: '#2563eb',
  admissionPrefix: process.env.APP_SHORT_NAME || 'PS',
  receiptPrefix: process.env.APP_SHORT_NAME || 'PS',
  currency: 'KES',
  fromEmail: env.HDM_FROM_EMAIL,
  fromName: env.HDM_FROM_NAME,
  smsSenderId: env.HDM_SMS_SENDER_ID,
  domain: env.APP_DOMAIN,
  email: '',
  phone: '',
  address: '',
  socials: {},
});

export const loadAdminConfig = async (force = false) => {
  const now = Date.now();
  if (!force && schoolCache && now - lastLoadedAt < TTL_MS) {
    return { school: schoolCache, settings: settingsCache };
  }

  let school = await School.findOne();
  if (!school) {
    school = await School.create(bootstrapDefaults());
    logger.info('School singleton bootstrapped from defaults');
  }

  let settings = await SystemSettings.findOne();
  if (!settings) {
    settings = await SystemSettings.create({
      maintenance: {
        web: 'off',
        staff: 'off',
        student: 'off',
        message: '',
        updatedAt: new Date(),
        updatedBy: null,
      },
      emailEnabled: env.HDM_EMAIL_ENABLED,
      smsEnabled: env.HDM_SMS_ENABLED,
    });
    logger.info('SystemSettings singleton bootstrapped from defaults');
  }

  schoolCache = school;
  settingsCache = settings;
  lastLoadedAt = now;

  return { school, settings };
};

export const getSchoolConfig = async () => {
  if (!schoolCache) await loadAdminConfig();
  return schoolCache;
};

export const getSchoolConfigSync = () => {
  if (!schoolCache) throw new Error('adminConfig not loaded — call loadAdminConfig() first');
  return schoolCache;
};

export const getSettingsConfig = async () => {
  if (!settingsCache) await loadAdminConfig();
  return settingsCache;
};

export const getSettingsConfigSync = () => {
  if (!settingsCache) throw new Error('adminConfig not loaded — call loadAdminConfig() first');
  return settingsCache;
};

export const invalidateAdminConfig = () => {
  schoolCache = null;
  settingsCache = null;
  lastLoadedAt = 0;
};

export const refreshAdminConfig = () => loadAdminConfig(true);