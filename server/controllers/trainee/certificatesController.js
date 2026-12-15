import Certificate from '../../models/Certificate.js';
import School from '../../models/School.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';
import { generateCertificatePdf } from '../../services/certificatePdfService.js';

export const getMyCertificates = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;

  const certificates = await Certificate.find({ trainee: traineeId, status: 'issued' })
    .populate('course', 'title')
    .populate('issuedBy', 'role')
    .sort({ issuedAt: -1 })
    .lean();

  const releasedCertificates = certificates
    .filter((certificate) => certificate.issuedBy?.role !== 'trainer')
    .map(({ issuedBy, ...certificate }) => certificate);

  return success(res, releasedCertificates, 'OK');
});

export const downloadMyCertificate = asyncHandler(async (req, res) => {
  const traineeId = req.user.traineeRef;
  const cert = await Certificate.findById(req.params.id)
    .populate('trainee', 'name admissionNumber')
    .populate('course', 'title')
    .populate('issuedBy', 'role')
    .lean();

  if (!cert) throw ApiError.notFound('Certificate not found');
  if (cert.trainee?._id.toString() !== traineeId.toString()) {
    throw ApiError.forbidden('Not your certificate');
  }
  if (cert.status !== 'issued' || cert.issuedBy?.role === 'trainer') {
    throw ApiError.badRequest('Certificate is not available until it is released');
  }

  const school = await School.findOne().lean();
  const pdfBuffer = await generateCertificatePdf({ school, certificate: cert });
  const safeCertificateNo = cert.certificateNo.replace(/[^a-z0-9-]/gi, '-');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', `attachment; filename="Certificate-${safeCertificateNo}.pdf"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  res.send(pdfBuffer);
});

export default { getMyCertificates, downloadMyCertificate };