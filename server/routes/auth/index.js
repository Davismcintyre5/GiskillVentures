import { Router } from 'express';
import { login, refresh, logout, me, forgotPassword, resetPassword, changePassword } from '../../controllers/public/authController.js';
import { uploadAvatar, deleteAvatar } from '../../controllers/public/avatarController.js';
import authenticate from '../../middleware/global/authenticate.js';
import { authLimiter } from '../../middleware/global/rateLimiter.js';
import uploadAvatarFile from '../../middleware/global/avatarUpload.js';

const router = Router();

router.post('/login', authLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post('/me/avatar', authenticate, uploadAvatarFile, uploadAvatar);
router.delete('/me/avatar', authenticate, deleteAvatar);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/change-password', authenticate, changePassword);

export default router;