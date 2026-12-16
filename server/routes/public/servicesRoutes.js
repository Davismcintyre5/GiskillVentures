import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/global/validate.js';
import { publicLimiter } from '../../middleware/global/rateLimiter.js';
import {
  listPublicServices,
  createPublicServiceRequest,
  getPublicServiceRequestStatus,
  verifyPublicServicePayment,
} from '../../controllers/public/servicesController.js';

const router = Router();

const createRequestSchema = z.object({
  serviceId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(32).optional().default(''),
  country: z.string().trim().min(2).max(80),
  details: z.string().trim().min(3).max(4000),
});

const lookupSchema = z.object({
  reference: z.string().trim().min(10).max(80),
  email: z.string().trim().email().max(254),
});

router.get('/', listPublicServices);
router.post('/requests', publicLimiter, validateBody(createRequestSchema), createPublicServiceRequest);
router.post('/requests/status', publicLimiter, validateBody(lookupSchema), getPublicServiceRequestStatus);
router.post('/requests/verify-payment', publicLimiter, validateBody(lookupSchema), verifyPublicServicePayment);

export default router;
