import { Response, NextFunction } from 'express';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import * as categoryService from '@/services/inventoryCategory.service';
import { sendSuccess } from '@/utils/apiResponse';

export async function list(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const categories = await categoryService.listInventoryCategories(req);
    sendSuccess(res, { categories });
  } catch (error) {
    next(error);
  }
}

export async function create(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const category = await categoryService.createInventoryCategory(req, req.body);
    sendSuccess(res, { category }, 'Categoría creada correctamente', 201);
  } catch (error) {
    next(error);
  }
}

export async function update(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    const category = await categoryService.updateInventoryCategory(req, req.params.categoryUuid, req.body);
    sendSuccess(res, { category }, 'Categoría actualizada');
  } catch (error) {
    next(error);
  }
}

export async function remove(req: AuthenticatedRequestInterface, res: Response, next: NextFunction) {
  try {
    await categoryService.deleteInventoryCategory(req, req.params.categoryUuid);
    sendSuccess(res, null, 'Categoría eliminada');
  } catch (error) {
    next(error);
  }
}