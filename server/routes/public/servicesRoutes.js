import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validateParams } from '../../middleware/global/validate.js';
import { publicLimiter } from '../../middleware/global/rateLimiter.js';
import { uploadServiceRequestFiles } from '../../middleware/global/serviceRequestFileUpload.js';
import {
  listPublicServices,
  createPublicServiceRequest,
  getPublicServiceRequestStatus,
  getPublicServiceLiveSession,
  getPublicServiceLiveSessionToken,
  requestPublicServiceMeeting,
  startPublicServicePayment,
  verifyPublicServicePayment,
  submitPublicServiceFeedback,
} from '../../controllers/public/servicesController.js';

const router = Router();

const createRequestSchema = z.object({
  serviceId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(32).optional().default(''),
  country: z.string().trim().min(2).max(80),
  details: z.string().trim().min(3).max(4000),
  requestUrl: z.string().trim().max(2000).optional().default('').refine((value) => {
    if (!value) return true;
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Request link must be a valid HTTPS URL'),
});

const lookupSchema = z.object({
  reference: z.string().trim().min(10).max(80),
  email: z.string().trim().email().max(254),
});

const startPaymentSchema = lookupSchema.extend({
  phone: z.string().trim().max(32).optional().default(''),
});

const meetingSchema = lookupSchema.extend({
  type: z.enum(['live_session', 'physical_meetup']),
});

const feedbackSchema = z.object({
  email: z.string().trim().email().max(254),
  type: z.enum(['review', 'complaint', 'redo']),
  message: z.string().trim().min(3).max(4000),
});

const referenceParamsSchema = z.object({
  reference: z.string().trim().min(10).max(80),
});

router.get('/', listPublicServices);
router.post('/requests', publicLimiter, uploadServiceRequestFiles, validateBody(createRequestSchema), createPublicServiceRequest);
router.post('/requests/status', publicLimiter, validateBody(lookupSchema), getPublicServiceRequestStatus);
router.post('/requests/start-payment', publicLimiter, validateBody(startPaymentSchema), startPublicServicePayment);
router.post('/requests/meeting', publicLimiter, validateBody(meetingSchema), requestPublicServiceMeeting);
router.post('/requests/verify-payment', publicLimiter, validateBody(lookupSchema), verifyPublicServicePayment);
router.get('/live-sessions/:id', publicLimiter, getPublicServiceLiveSession);
router.get('/live-sessions/:id/token', publicLimiter, getPublicServiceLiveSessionToken);
router.post(
  '/requests/:reference/feedback',
  publicLimiter,
  validateParams(referenceParamsSchema),
  uploadServiceRequestFiles,
  validateBody(feedbackSchema),
  submitPublicServiceFeedback,
);

export default router;
