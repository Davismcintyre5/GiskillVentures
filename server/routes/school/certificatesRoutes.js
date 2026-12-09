import { Router } from 'express';
import { listCertificates, issueCertificate } from '../../controllers/school/certificatesController.js';

const router = Router();

router.get('/', listCertificates);
router.post('/', issueCertificate);

export default router;