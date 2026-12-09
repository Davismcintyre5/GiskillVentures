import { Router } from 'express';
import { handleLiveKitEvent } from '../../controllers/webhooks/livekitController.js';
import livekitSignatureCheck from '../../middleware/webhook/livekitSignatureCheck.js';

const router = Router();
router.post('/', livekitSignatureCheck, handleLiveKitEvent);
export default router;