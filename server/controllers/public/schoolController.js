import School from '../../models/School.js';
import ApiError from '../../utils/apiError.js';
import { success } from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';

export const getPublicSchool = asyncHandler(async (req, res) => {
  const school = await School.findOne().lean();
  if (!school) throw ApiError.notFound('School not configured');

  return success(res, {
    _id: school._id,
    name: school.name,
    shortName: school.shortName,
    tagline: school.tagline,
    description: school.description,
    vision: school.vision,
    mission: school.mission,
    logoUrl: school.logoUrl,
    logoDarkUrl: school.logoDarkUrl,
    logoLightUrl: school.logoLightUrl,
    faviconUrl: school.faviconUrl,
    primaryColor: school.primaryColor,
    secondaryColor: school.secondaryColor,
    accentColor: school.accentColor,
    email: school.email,
    phone: school.phone,
    address: school.address,
    socials: school.socials || {},
    hubs: school.hubs || [],
    admissionPrefix: school.admissionPrefix,
    receiptPrefix: school.receiptPrefix,
    currency: school.currency,
    showUsd: school.showUsd,
    exchangeRateUsdToKes: school.exchangeRateUsdToKes,
    domain: school.domain,
    timezone: school.timezone,
    operations: school.operations || {},
    sponsorPackages: school.sponsorPackages || [],
    studyAbroad: school.studyAbroad || {},
  });
});

export default { getPublicSchool };