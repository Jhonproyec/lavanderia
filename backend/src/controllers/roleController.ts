import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as roleService from '@/services/role.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function catalog(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const modules = await roleService.getPermissionCatalog(req);
    sendSuccess(res, { modules });
  } catch (error) {
    next(error);
  }
}

export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const roles = await roleService.listRoles(req);
    sendSuccess(res, { roles });
  } catch (error) {
    next(error);
  }
}

export async function detail(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const role = await roleService.getRoleDetail(req, req.params.roleUuid);
    sendSuccess(res, { role });
  } catch (error) {
    next(error);
  }
}

export async function create(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const role = await roleService.createRole(req, req.body);
    sendSuccess(res, { role }, 'Rol creado correctamente', 201);
  } catch (error) {
    next(error);
  }
}

export async function update(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const role = await roleService.updateRole(req, req.params.roleUuid, req.body);
    sendSuccess(res, { role }, 'Rol actualizado');
  } catch (error) {
    next(error);
  }
}

export async function remove(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await roleService.deleteRole(req, req.params.roleUuid);
    sendSuccess(res, null, 'Rol eliminado');
  } catch (error) {
    next(error);
  }
}