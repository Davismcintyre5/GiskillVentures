import Certificate from '../../models/Certificate.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const verifyCertificate = asyncHandler(async (req, res) => {
  const verificationId = String(req.query.verificationId || '').trim().toLowerCase();
  if (!verificationId) {
    return success(res, { valid: false }, 'Verification ID is required');
  }

  const certificate = await Certificate.findOne({
    verificationId,
    status: 'issued',
  })
    .populate('trainee', 'name')
    .populate('course', 'title')
    .populate('issuedBy', 'role')
    .lean();

  if (
    !certificate ||
    certificate.issuedBy?.role === 'trainer' ||
    !certificate.trainee ||
    !certificate.course
  ) {
    return success(res, { valid: false }, 'Certificate not found or not publicly verifiable');
  }

  return success(res, {
    valid: true,
    certificate: {
      certificateNo: certificate.certificateNo,
      verificationId: certificate.verificationId,
      recipientName: certificate.trainee.name,
      courseTitle: certificate.course.title,
      issuedAt: certificate.issuedAt,
    },
  }, 'Certificate verified');
});

export default { verifyCertificate };
