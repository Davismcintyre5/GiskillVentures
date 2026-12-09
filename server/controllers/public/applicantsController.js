import axios from 'axios';
import Applicant from '../../models/Applicant.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import logger from '../../utils/logger.js';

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
  }).lean();

  if (!applicant || !applicant.offerLetterUrl) {
    throw ApiError.notFound('Offer letter not found');
  }

  try {
    // Fetch the PDF from Cloudinary as a stream
    const response = await axios.get(applicant.offerLetterUrl, {
      responseType: 'stream',
    });

    const safeRef = applicant.referenceNumber.replace(/\//g, '-');
    
    // Set headers to force download as PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Offer-Letter-${safeRef}.pdf"`);
    
    // Pipe the stream to the client
    response.data.pipe(res);
  } catch (err) {
    logger.error({ err: err.message, ref }, 'Failed to stream offer letter');
    throw ApiError.serviceUnavailable('Could not download the PDF at this time');
  }
});

export default { getOfferLetter, downloadOfferLetterPdf };