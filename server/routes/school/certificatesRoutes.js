import { Router } from 'express';
import {
  listCertificates,
  issueCertificate,
  downloadCertificatePdf,
} from '../../controllers/school/certificatesController.js';

const router = Router();

router.get('/', listCertificates);
router.get('/:id/pdf', downloadCertificatePdf);
router.post('/', issueCertificate);

export default router;