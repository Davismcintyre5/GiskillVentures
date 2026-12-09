import LegalDocument from '../../models/LegalDocument.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const listLegalDocs = asyncHandler(async (req, res) => {
  const docs = await LegalDocument.find().sort({ type: 1, version: -1 }).lean();
  return success(res, docs);
});

export const createLegalDoc = asyncHandler(async (req, res) => {
  const { type, title, content, effectiveAt } = req.body;
  
  
  await LegalDocument.updateMany({ type, isCurrent: true }, { $set: { isCurrent: false } });

  
  const latest = await LegalDocument.findOne({ type }).sort({ version: -1 }).lean();
  const nextVersion = latest ? latest.version + 1 : 1;

  const doc = await LegalDocument.create({
    type, title, content,
    version: nextVersion,
    effectiveAt: effectiveAt || new Date(),
    isCurrent: true,
    publishedBy: req.user.id,
  });

  return success(res, doc, 'Legal document published');
});

export default { listLegalDocs, createLegalDoc };

