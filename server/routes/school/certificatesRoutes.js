import { Router } from 'express';
import {
  listCertificates,
  issueCertificate,
  releaseCertificate,
  downloadCertificatePdf,
} from '../../controllers/school/certificatesController.js';

const router = Router();

router.get('/', listCertificates);
router.get('/:id/pdf', downloadCertificatePdf);
router.patch('/:id/release', releaseCertificate);
router.post('/', issueCertificate);

export default router;