import { Router } from 'express';
import { listSponsorships } from '../../controllers/school/sponsorshipsController.js';

const router = Router();

router.get('/', listSponsorships);

export default router;
