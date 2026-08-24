import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as onboardingService from '@/services/onboarding.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function complete(
  req: AuthenticatedRequestInterface,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await onboardingService.completeOnboarding(req, req.body);
    sendSuccess(res, result, 'Configuración inicial completada');
  } catch (error) {
    next(error);
  }
}