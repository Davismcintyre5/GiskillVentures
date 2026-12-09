import { Router } from 'express';
import { listPayments, recordPayment, voidPayment } from '../../controllers/school/paymentsController.js';

const router = Router();

router.get('/', listPayments);
router.post('/', recordPayment);
router.post('/:id/void', voidPayment);

export default router;