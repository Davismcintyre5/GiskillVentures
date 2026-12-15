import env from './env.js';
import { getSchoolConfig, getSchoolConfigSync } from './adminConfig.js';

const buildBrand = (school) => ({
  slug: env.APP_SLUG,
  domain: env.APP_DOMAIN,
  appUrl: env.APP_URL.replace(/\/+$/, ''),
  version: env.APP_VERSION,
  name: school.name,
  shortName: school.shortName,
  tagline: school.tagline,
  logoUrl: school.logoUrl,
  logoDarkUrl: school.logoDarkUrl,
  logoLightUrl: school.logoLightUrl,
  stampUrl: school.stampUrl,
  letterheadUrl: school.letterheadUrl,
  primaryColor: school.primaryColor,
  secondaryColor: school.secondaryColor,
  admissionPrefix: school.admissionPrefix,
  receiptPrefix: school.receiptPrefix,
  currency: school.currency,
  showUsd: school.showUsd,
  exchangeRateUsdToKes: school.exchangeRateUsdToKes,
  fromEmail: school.fromEmail,
  fromName: school.fromName,
  smsSenderId: school.smsSenderId,
  email: school.email,
  phone: school.phone,
  address: school.address,
  socials: school.socials,
  hubs: school.hubs,
  timezone: school.timezone,
});

export const getBrand = async () => buildBrand(await getSchoolConfig());
export const getBrandSync = () => buildBrand(getSchoolConfigSync());