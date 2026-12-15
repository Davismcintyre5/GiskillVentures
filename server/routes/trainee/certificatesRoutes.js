import { Router } from 'express';
import { getMyCertificates, downloadMyCertificate } from '../../controllers/trainee/certificatesController.js';

const router = Router();

router.get('/', getMyCertificates);
router.get('/:id/download', downloadMyCertificate);

export default router;