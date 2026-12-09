import { Router } from 'express';
import { handleCallback } from '../../controllers/webhooks/mpesaController.js';
import safaricomIPs from '../../middleware/webhook/safaricomIPs.js';

const router = Router();
router.post('/', safaricomIPs, handleCallback);
export default router;