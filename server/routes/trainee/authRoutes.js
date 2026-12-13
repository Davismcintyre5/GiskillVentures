import { Router } from 'express';
import { register } from '../../controllers/trainee/authController.js';
import { authLimiter } from '../../middleware/global/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, register);

export default router;