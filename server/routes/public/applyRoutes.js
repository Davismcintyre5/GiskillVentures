import { Router } from 'express';
import { submitApplication } from '../../controllers/public/applyController.js';
import { validateBody } from '../../middleware/global/validate.js';
import { z } from 'zod';

const router = Router();

const applySchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(9).max(20),
  courseId: z.string().optional(),
  courseName: z.string().max(200).optional(),
  message: z.string().max(2000).optional(),
});

router.post('/', validateBody(applySchema), submitApplication);

export default router;