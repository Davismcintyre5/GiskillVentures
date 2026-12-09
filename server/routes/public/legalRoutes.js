import { Router } from 'express';
import { getPublicLegal } from '../../controllers/public/legalController.js';

const router = Router();
router.get('/:type', getPublicLegal);

export default router;