import School from '../../models/School.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { refreshAdminConfig } from '../../config/adminConfig.js';
import { invalidateAdminConfig } from '../../config/adminConfig.js';
import { resolveSchoolContent } from '../../utils/defaultSchoolContent.js';
import { uploadImage, uploadPdf } from '../../services/uploadService.js';

const brandImageAssets = new Set([
  'logoUrl',
  'logoDarkUrl',
  'logoLightUrl',
  'faviconUrl',
  'stampUrl',
  'certificateTemplateUrl',
  'receiptTemplateUrl',
  'directorSignatureUrl',
]);
const brandAssetKeys = new Set([...brandImageAssets, 'letterheadUrl']);

const hasValidFileSignature = (file) => {
  const { buffer, mimetype } = file;
  if (mimetype === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimetype === 'image/webp') {
    return buffer.length >= 12
      && buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  if (mimetype === 'application/pdf') {
    return buffer.subarray(0, 1024).toString('ascii').includes('%PDF-');
  }
  return false;
};

export const getSchool = asyncHandler(async (req, res) => {
  const school = await School.findOne().lean();
  if (!school) throw ApiError.notFound('School not found');
  return success(res, resolveSchoolContent(school));
});

export const updateSchool = asyncHandler(async (req, res) => {
  const allowed = [
    'name', 'shortName', 'tagline', 'description', 'vision', 'mission',
    'logoUrl', 'logoDarkUrl', 'logoLightUrl', 'faviconUrl', 'stampUrl', 'letterheadUrl', 'certificateTemplateUrl', 'receiptTemplateUrl', 'directorSignatureUrl',
    'primaryColor', 'secondaryColor', 'accentColor', 'email', 'phone', 'address',
    'socials', 'hubs', 'admissionPrefix', 'receiptPrefix', 'currency',
    'showUsd', 'exchangeRateUsdToKes', 'fromEmail', 'fromName', 'smsSenderId', 'domain', 'timezone',
    'autoSignDocuments',
    'studyAbroad', 'sponsorPackages', 'operations'
  ];

  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const school = await School.findOneAndUpdate({}, { $set: updates }, { new: true, runValidators: true });
  invalidateAdminConfig();
  await refreshAdminConfig();

  return success(res, school, 'School updated');
});

export const uploadBrandAsset = asyncHandler(async (req, res) => {
  const { assetKey } = req.params;
  const file = req.file;

  if (!brandAssetKeys.has(assetKey)) throw ApiError.badRequest('Unsupported brand asset.');
  if (!file) throw ApiError.badRequest('No brand asset file uploaded.');
  if (!hasValidFileSignature(file)) throw ApiError.badRequest('File contents do not match an allowed image or PDF type.');

  const isPdf = file.mimetype === 'application/pdf';
  const maxBytes = isPdf ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw ApiError.badRequest(`Brand asset exceeds the ${isPdf ? 10 : 5} MB limit.`);
  }

  const uploaded = isPdf
    ? await uploadPdf(file.buffer, { folder: 'school-branding' })
    : await uploadImage(file.buffer, { folder: 'school-branding' });

  return success(res, { url: uploaded.secure_url, publicId: uploaded.public_id }, 'Brand asset uploaded');
});

export default { getSchool, updateSchool, uploadBrandAsset };