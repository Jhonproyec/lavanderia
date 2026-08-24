import { Router } from 'express';
import * as subscriptionController from '@/controllers/subscriptionController';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';

const router = Router();

router.get('/me', authenticateToken, tenantContext, subscriptionController.getMyStatus);

export default router;