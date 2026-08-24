import { Router } from 'express';
import * as adminController from '@/controllers/subscriptionadminController';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';
import { requireSuperAdmin } from '@/middleware/requiresuperadminMiddleware';
import { validate } from '@/middleware/validationMiddleware';
import { markAsPaidSchema } from '@/validators/subscriptionadminValidators';

const router = Router();

router.use(authenticateToken, tenantContext, requireSuperAdmin);

router.get('/companies', adminController.list);
router.post('/companies/:companyUuid/mark-paid', validate(markAsPaidSchema), adminController.markPaid);
router.post('/companies/:companyUuid/suspend', adminController.suspend);
router.post('/companies/:companyUuid/reactivate', adminController.reactivate);
router.post('/companies/:companyUuid/set-lifetime', adminController.setLifetime);

export default router;