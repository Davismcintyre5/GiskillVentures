import School from '../models/School.js';
import ServiceRequest from '../models/ServiceRequest.js';
import logger from '../utils/logger.js';
import { notifyCareerOpportunityPublished } from './careerNotificationService.js';

export const getServiceRequestAmountKes = (serviceRequest, fallbackExchangeRate = 0) => {
  const amount = Number(serviceRequest.payment?.amountMinor);
  if (!Number.isSafeInteger(amount) || amount < 1) return null;

  const currency = String(serviceRequest.payment?.currency || '').toUpperCase();
  if (currency === 'KES') return Math.round(amount / 100);
  if (currency !== 'USD') return null;

  const exchangeRate = Number(serviceRequest.exchangeRateUsdToKes || fallbackExchangeRate);
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) return null;
  const amountKes = Math.round((amount / 100) * exchangeRate);
  return Number.isSafeInteger(amountKes) && amountKes > 0 ? amountKes : null;
};

export const calculateCareerPayoutKes = (amountKes, sharePercentage) => (
  Math.round((amountKes * sharePercentage) / 100)
);

export const sanitizeCareerBrief = (value) => String(value || '')
  .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[contact details removed]')
  .replace(/https?:\/\/\S+/gi, '[link removed]')
  .replace(/\+?\d[\d\s().-]{7,}\d/g, (number) => (
    /^\d{4}-\d{2}-\d{2}$/.test(number) ? number : '[contact details removed]'
  ))
  .trim();

export const prepareCareerListingAfterRequest = async (serviceRequest, schoolSettings = null) => {
  if (serviceRequest.status !== 'submitted' || serviceRequest.assignedTo) return;

  const filter = {
    _id: serviceRequest._id,
    status: 'submitted',
    assignedTo: null,
    'careerListing.status': { $in: [null, 'not_listed'] },
  };
  const school = schoolSettings || await School.findOne()
    .select('careerSharePercentage autoPublishCareerServices')
    .lean();
  if (!school) {
    logger.error(
      { serviceRequestId: String(serviceRequest._id) },
      'Unable to load career settings after service request creation',
    );
    await ServiceRequest.updateOne(filter, {
      $set: { 'careerListing.status': 'pending_approval' },
    });
    return;
  }

  const fullAmountKes = getServiceRequestAmountKes(serviceRequest);
  const canAutoPublish = school.autoPublishCareerServices && fullAmountKes !== null;
  if (school.autoPublishCareerServices && fullAmountKes === null) {
    logger.warn(
      { serviceRequestId: String(serviceRequest._id), currency: serviceRequest.payment.currency },
      'Career listing awaits approval because the service amount cannot be converted to KES',
    );
  }

  const updates = {
    'careerListing.status': canAutoPublish ? 'published' : 'pending_approval',
  };
  if (canAutoPublish) {
    const sharePercentage = school.careerSharePercentage ?? 50;
    updates['careerListing.fullAmountKes'] = fullAmountKes;
    updates['careerListing.sharePercentage'] = sharePercentage;
    updates['careerListing.payoutAmountKes'] = calculateCareerPayoutKes(fullAmountKes, sharePercentage);
    updates['careerListing.publishedAt'] = new Date();
    updates['careerListing.publishedBy'] = null;
  }
  const result = await ServiceRequest.updateOne(filter, { $set: updates });
  if (result.matchedCount === 0) {
    logger.warn(
      { serviceRequestId: String(serviceRequest._id) },
      'Career listing was not updated because the request is no longer eligible',
    );
  } else if (canAutoPublish) {
    await notifyCareerOpportunityPublished(serviceRequest);
  }
};

export const reconcileRecentAutoCareerListings = async () => {
  const school = await School.findOne()
    .select('careerSharePercentage autoPublishCareerServices')
    .lean();
  if (!school?.autoPublishCareerServices) return;

  const requests = await ServiceRequest.find({
    status: 'submitted',
    assignedTo: null,
    'careerListing.status': { $in: [null, 'not_listed'] },
  })
    .select('reference serviceName status assignedTo payment.amountMinor payment.currency exchangeRateUsdToKes')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  await Promise.all(
    requests.map((request) => prepareCareerListingAfterRequest(request, school)),
  );
};

export const prepareCareerListingAfterPayment = prepareCareerListingAfterRequest;
