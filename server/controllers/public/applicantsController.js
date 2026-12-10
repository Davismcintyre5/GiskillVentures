import Applicant from '../../models/Applicant.js';
import School from '../../models/School.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { createOfferLetterPdf } from '../../services/offerLetterPdfService.js';

export const getOfferLetter = asyncHandler(async (req, res) => {
  const { ref } = req.params;
  
  const applicant = await Applicant.findOne({ 
    referenceNumber: ref.toUpperCase(),
    status: 'accepted' 
  }).lean();

  if (!applicant) {
    throw ApiError.notFound('Invalid reference number or offer not ready');
  }

  return success(res, {
    name: applicant.name,
    courseName: applicant.courseName || 'General Admission',
    referenceNumber: applicant.referenceNumber,
    offerLetterUrl: applicant.offerLetterUrl, // Still send this for reference
    acceptedAt: applicant.reviewedAt,
  }, 'OK');
});

export const downloadOfferLetterPdf = asyncHandler(async (req, res) => {
  const { ref } = req.params;
  
  const applicant = await Applicant.findOne({
    referenceNumber: ref.toUpperCase(),
    status: 'accepted' 
  })
    .populate('courseId')
    .lean();

  if (!applicant) {
    throw ApiError.notFound('Offer letter not found');
  }

  const school = await School.findOne().lean();
  if (!school) throw ApiError.notFound('School settings not found');

  const pdfBuffer = await createOfferLetterPdf(school, applicant, applicant.courseId);
  const safeRef = applicant.referenceNumber.replace(/\//g, '-');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename="Offer-Letter-${safeRef}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

export default { getOfferLetter, downloadOfferLetterPdf };