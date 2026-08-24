import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as subscriptionService from '@/services/subscription.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function getMyStatus(
  req: AuthenticatedRequestInterface,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = await subscriptionService.getMySubscriptionStatus(req);
    sendSuccess(res, status);
  } catch (error) {
    next(error);
  }
}