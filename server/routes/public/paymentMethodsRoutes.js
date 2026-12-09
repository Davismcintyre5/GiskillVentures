import { Router } from 'express';
import { listPublicPaymentMethods } from '../../controllers/public/paymentMethodsController.js';

const router = Router();

router.get('/', listPublicPaymentMethods);

export default router;
