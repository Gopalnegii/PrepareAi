import { Router } from 'express';
import { verifyToken, authorizeRoles } from '../middleware/auth.js';
import { getAdminOverview } from '../controllers/adminController.js';

const router = Router();

router.get('/overview', verifyToken, authorizeRoles('admin'), getAdminOverview);

export default router;
