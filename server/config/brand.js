import env from './env.js';
import { getSchoolConfig, getSchoolConfigSync } from './adminConfig.js';

const buildBrand = (school) => ({
  slug: env.APP_SLUG,
  domain: env.APP_DOMAIN,
  version: env.APP_VERSION,
  name: school.name,
  shortName: school.shortName,
  logoUrl: school.logoUrl,
  primaryColor: school.primaryColor,
  admissionPrefix: school.admissionPrefix,
  receiptPrefix: school.receiptPrefix,
  currency: school.currency,
  fromEmail: school.fromEmail,
  fromName: school.fromName,
  smsSenderId: school.smsSenderId,
});

export const getBrand = async () => buildBrand(await getSchoolConfig());
export const getBrandSync = () => buildBrand(getSchoolConfigSync());