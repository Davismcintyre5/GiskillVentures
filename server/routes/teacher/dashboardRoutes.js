import { Router } from 'express';
import { getDashboard } from '../../controllers/teacher/dashboardController.js';

const router = Router();

router.get('/', getDashboard);

export default router;