import School from '../models/School.js';
import SystemSettings from '../models/SystemSettings.js';
import env from './env.js';
import logger from '../utils/logger.js';
import { DEFAULT_SCHOOL_CONTENT } from '../utils/defaultSchoolContent.js';

let schoolCache = null;
let settingsCache = null;
let lastLoadedAt = 0;

const TTL_MS = 5 * 60 * 1000;

const bootstrapDefaults = () => ({
  name: env.APP_NAME,
  shortName: env.APP_SHORT_NAME,
  tagline: '',
  description: '',
  logoUrl: '',
  logoDarkUrl: '',
  logoLightUrl: '',
  faviconUrl: '',
  stampUrl: '',
  letterheadUrl: '',
  certificateTemplateUrl: '',
  receiptTemplateUrl: '',
  directorSignatureUrl: '',
  autoSignDocuments: {},
  primaryColor: '#162A45',
  secondaryColor: '#2B4C7E',
  accentColor: '#D97706',
  email: '',
  phone: '',
  address: '',
  socials: {},
  hubs: [],
  admissionPrefix: env.APP_SHORT_NAME,
  receiptPrefix: env.APP_SHORT_NAME,
  currency: 'KES',
  showUsd: false,
  exchangeRateUsdToKes: 0,
  serviceExchangeRateUsdToKes: 0,
  fromEmail: env.HDM_FROM_EMAIL,
  fromName: env.HDM_FROM_NAME,
  smsSenderId: env.HDM_SMS_SENDER_ID,
  domain: env.APP_DOMAIN,
  timezone: env.TIMEZONE,
  ...DEFAULT_SCHOOL_CONTENT,
});

export const loadAdminConfig = async (force = false) => {
  const now = Date.now();
  if (!force && schoolCache && now - lastLoadedAt < TTL_MS) {
    return { school: schoolCache, settings: settingsCache };
  }

  let school = await School.findOne();
  if (!school) {
    school = await School.create(bootstrapDefaults());
    logger.info('School singleton bootstrapped from env defaults');
  }

  let settings = await SystemSettings.findOne();
  if (!settings) {
    settings = await SystemSettings.create({
      maintenance: {
        web: 'off',
        staff: 'off',
        trainee: 'off',
        message: '',
        updatedAt: new Date(),
        updatedBy: null,
      },
      emailEnabled: env.HDM_EMAIL_ENABLED,
      smsEnabled: env.HDM_SMS_ENABLED,
    });
    logger.info('SystemSettings singleton bootstrapped from env defaults');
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
  if (!schoolCache) {
    throw new Error('adminConfig not loaded — call loadAdminConfig() first');
  }
  return schoolCache;
};

export const getSettingsConfig = async () => {
  if (!settingsCache) await loadAdminConfig();
  return settingsCache;
};

export const getSettingsConfigSync = () => {
  if (!settingsCache) {
    throw new Error('adminConfig not loaded — call loadAdminConfig() first');
  }
  return settingsCache;
};

export const invalidateAdminConfig = () => {
  schoolCache = null;
  settingsCache = null;
  lastLoadedAt = 0;
};

export const refreshAdminConfig = () => loadAdminConfig(true);