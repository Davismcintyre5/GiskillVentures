import { Router } from 'express';
import { getFinanceDashboard } from '../../controllers/school/feesController.js';

const router = Router();

router.get('/balances', getFinanceDashboard);

export default router;