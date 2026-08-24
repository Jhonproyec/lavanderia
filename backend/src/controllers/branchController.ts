import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { Response, NextFunction } from "express";
import * as branchService from '@/services/branch.service';
import { sendSuccess } from "@/utils/apiResponse";

export async function create(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const branch = await branchService.createBranch(req, req.body);
    sendSuccess(res, { branch }, 'Sucursal creada correctamente', 201);
  } catch (error) {
    next(error);
  }
}
 
export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const branches = await branchService.listBranches(req);
    sendSuccess(res, { branches });
  } catch (error) {
    next(error);
  }
}
 
export async function detail(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const branch = await branchService.getBranchDetail(req, req.params.branchUuid);
    sendSuccess(res, { branch });
  } catch (error) {
    next(error);
  }
}
 
export async function update(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const branch = await branchService.updateBranch(req, req.params.branchUuid, req.body);
    sendSuccess(res, { branch }, 'Sucursal actualizada correctamente');
  } catch (error) {
    next(error);
  }
}
 
export async function setActive(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await branchService.setBranchActive(req, req.params.branchUuid, req.body.isActive);
    sendSuccess(res, null, req.body.isActive ? 'Sucursal activada' : 'Sucursal desactivada');
  } catch (error) {
    next(error);
  }
}