import { Router } from 'express';
import { handlePaystackWebhook } from '../../controllers/webhooks/paystackController.js';

const router = Router();

router.post('/', handlePaystackWebhook);

export default router;
