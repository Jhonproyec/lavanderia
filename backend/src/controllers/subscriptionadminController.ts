import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as adminService from '@/services/subscriptionadmin.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const companies = await adminService.listCompaniesSubscriptions(req);
    sendSuccess(res, { companies });
  } catch (error) {
    next(error);
  }
}

export async function markPaid(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const result = await adminService.markAdPaid(req, req.params.companyUuid, req.body.months);
    sendSuccess(res, result, 'Pago registrado, suscripción activada');
  } catch (error) {
    next(error);
  }
}

export async function suspend(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await adminService.suspendSubscription(req, req.params.companyUuid);
    sendSuccess(res, null, 'Suscripción suspendida');
  } catch (error) {
    next(error);
  }
}

export async function reactivate(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await adminService.reactivateSubscription(req, req.params.companyUuid);
    sendSuccess(res, null, 'Suscripción reactivada');
  } catch (error) {
    next(error);
  }
}

export async function setLifetime(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await adminService.setLifetimeLicense(req, req.params.companyUuid);
    sendSuccess(res, null, 'Licencia sin expiración activada');
  } catch (error) {
    next(error);
  }
}