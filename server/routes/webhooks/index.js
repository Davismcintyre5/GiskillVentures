import { Router } from 'express';
import mpesaRoutes from './mpesaRoutes.js';
import livekitRoutes from './livekitRoutes.js';

const router = Router();
router.use('/mpesa', mpesaRoutes);
router.use('/livekit', livekitRoutes);
export default router;