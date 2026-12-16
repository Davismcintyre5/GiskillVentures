import { Router } from 'express';
import {
  listPayments,
  recordManualPayment,
  initiateAdminStkPayment,
  getPaymentStatus,
  downloadReceipt,
  voidPayment,
} from '../../controllers/school/paymentsController.js';

const router = Router();

router.get('/', listPayments);
router.post('/manual', recordManualPayment);
router.post('/stk/initiate', initiateAdminStkPayment);
router.get('/:id/status', getPaymentStatus);
router.get('/:id/receipt', downloadReceipt); // <-- Added
router.post('/:id/void', voidPayment);

export default router;