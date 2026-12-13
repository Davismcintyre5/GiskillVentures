import { Router } from 'express';
import { getDashboard } from '../../controllers/trainee/dashboardController.js';

const router = Router();

router.get('/', getDashboard);

export default router;