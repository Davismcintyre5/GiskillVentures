import { Router } from 'express';
import { listLegalDocs, createLegalDoc } from '../../controllers/school/legalController.js';

const router = Router();

router.get('/', listLegalDocs);
router.post('/', createLegalDoc);

export default router;