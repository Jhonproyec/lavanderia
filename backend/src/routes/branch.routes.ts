import { authenticateToken } from "@/middleware/authMiddleware";
import { tenantContext } from "@/middleware/tenantContextMiddleware";
import { Router } from "express";
import * as branchController from '@/controllers/branchController';
import { validate } from "@/middleware/validationMiddleware";
import { createBranchSchema, setActiveSchema, updateBranchSchema } from "@/validators/branchValidators";
import { requirePermission } from "@/middleware/requirepermissionMiddleware";

const router = Router();
 
router.use(authenticateToken, tenantContext);
 
router.get('/', branchController.list);
router.get('/:branchUuid', requirePermission('sucursales.ver'), branchController.detail);
router.post('/', requirePermission('sucursales.crear'), validate(createBranchSchema), branchController.create);
router.patch('/:branchUuid', requirePermission('sucursales.editar'), validate(updateBranchSchema), branchController.update);
router.patch('/:branchUuid/active', requirePermission('sucursales.editar'), validate(setActiveSchema), branchController.setActive);
 
export default router;