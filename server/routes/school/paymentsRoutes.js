import { Router } from 'express';
import { listPayments, recordManualPayment, downloadReceipt, voidPayment } from '../../controllers/school/paymentsController.js';

const router = Router();

router.get('/', listPayments);
router.post('/manual', recordManualPayment);
router.get('/:id/receipt', downloadReceipt); // <-- Added
router.post('/:id/void', voidPayment);

export default router;