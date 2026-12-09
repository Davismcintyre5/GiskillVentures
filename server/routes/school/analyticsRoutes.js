import { Router } from 'express';
import { getAnalytics } from '../../controllers/school/analyticsController.js';

const router = Router();

router.get('/', getAnalytics);

export default router;