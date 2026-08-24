import { Router } from 'express';
import * as onboardingController from '@/controllers/onboardingControllet';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';
import { validate } from '@/middleware/validationMiddleware';
import { completeOnboardingSchema } from '@/validators/onboardingValidator';

const router = Router();

router.post(
  '/complete',
  authenticateToken,
  tenantContext,
  validate(completeOnboardingSchema),
  onboardingController.complete
);

export default router;