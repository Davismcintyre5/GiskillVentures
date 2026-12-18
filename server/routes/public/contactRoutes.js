import { Router } from 'express';
import { submitContact } from '../../controllers/public/contactController.js';
import { validateBody } from '../../middleware/global/validate.js';
import { z } from 'zod';

const router = Router();

const contactSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  message: z.string().min(5).max(3000),
  source: z.enum(['general', 'study_abroad']).optional().default('general'),
});

router.post('/', validateBody(contactSchema), submitContact);

export default router;