import LegalDocument from '../../models/LegalDocument.js';
import ApiError from '../../utils/apiError.js';
import { success } from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';

const VALID_TYPES = ['terms', 'privacy', 'refund', 'cookie'];

export const getPublicLegal = asyncHandler(async (req, res) => {
  const { type } = req.params;
  if (!VALID_TYPES.includes(type)) throw ApiError.badRequest('Invalid legal type');

  const doc = await LegalDocument.findOne({ type, isCurrent: true }).lean();
  if (!doc) throw ApiError.notFound('Document not found');

  return success(res, {
    _id: doc._id,
    type: doc.type,
    title: doc.title,
    content: doc.content,
    version: doc.version,
    effectiveAt: doc.effectiveAt,
  });
});

export default { getPublicLegal };