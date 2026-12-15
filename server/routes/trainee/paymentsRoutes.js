import { Router } from 'express';
import {
  getMyPayments,
  getMyBalance,
  initiatePayment,
  getPaymentStatus,
  downloadMyReceipt,
} from '../../controllers/trainee/paymentsController.js';

const router = Router();

router.get('/', getMyPayments);
router.get('/balance', getMyBalance);
router.post('/initiate', initiatePayment);
router.get('/:id/status', getPaymentStatus);
router.get('/:id/receipt', downloadMyReceipt);

export default router;