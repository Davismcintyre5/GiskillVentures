import { Router } from 'express';
import { login, refresh, logout, me, forgotPassword, resetPassword, changePassword } from '../../controllers/public/authController.js';
import authenticate from '../../middleware/global/authenticate.js';
import { authLimiter } from '../../middleware/global/rateLimiter.js';

const router = Router();

router.post('/login', authLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/change-password', authenticate, changePassword);

export default router;