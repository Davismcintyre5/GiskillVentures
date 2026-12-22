import { Router } from 'express';
import { z } from 'zod';
import { validateBody, validateQuery } from '../../middleware/global/validate.js';
import { publicLimiter } from '../../middleware/global/rateLimiter.js';
import {
  createPublicSponsorship,
  getPublicSponsorshipStatus,
} from '../../controllers/public/sponsorshipsController.js';

const router = Router();

const createSchema = z.object({
  packageId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(32).optional().default(''),
  country: z.string().trim().min(2).max(80),
  amountCents: z.number().int().positive(),
  paymentMethod: z.enum(['mpesa', 'bank', 'paystack']).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

router.post('/', publicLimiter, validateBody(createSchema), createPublicSponsorship);
router.get(
  '/status',
  publicLimiter,
  validateQuery(z.object({
    reference: z.string().trim().min(10).max(80),
    email: z.string().trim().email().max(254),
  })),
  getPublicSponsorshipStatus,
);

export default router;
