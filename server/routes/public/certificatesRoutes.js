import { Router } from 'express';
import { verifyCertificate } from '../../controllers/public/certificatesController.js';

const router = Router();

router.get('/verify', verifyCertificate);

export default router;
