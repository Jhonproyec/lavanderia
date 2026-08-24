import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as userService from '@/services/user.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const users = await userService.listUsers(req);
    sendSuccess(res, { users });
  } catch (error) {
    next(error);
  }
}

export async function detail(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const user = await userService.getUserDetail(req, req.params.userUuid);
    sendSuccess(res, { user });
  } catch (error) {
    next(error);
  }
}

export async function create(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const user = await userService.createUser(req, req.body);
    sendSuccess(res, { user }, 'Usuario creado correctamente', 201);
  } catch (error) {
    next(error);
  }
}

export async function update(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const user = await userService.updateUser(req, req.params.userUuid, req.body);
    sendSuccess(res, { user }, 'Usuario actualizado');
  } catch (error) {
    next(error);
  }
}

export async function deactivate(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await userService.deactivateUser(req, req.params.userUuid);
    sendSuccess(res, null, 'Usuario desactivado');
  } catch (error) {
    next(error);
  }
}