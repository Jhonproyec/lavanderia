import { Router } from 'express';
import * as userController from '@/controllers/userController';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';
import { requirePermission } from '@/middleware/requirepermissionMiddleware';
import { validate } from '@/middleware/validationMiddleware';
import { createUserSchema, updateUserSchema } from '@/validators/userValidators';

const router = Router();

router.use(authenticateToken, tenantContext);

router.get('/', requirePermission('usuarios.ver'), userController.list);
router.get('/:userUuid', requirePermission('usuarios.ver'), userController.detail);
router.post('/', requirePermission('usuarios.crear'), validate(createUserSchema), userController.create);
router.patch('/:userUuid', requirePermission('usuarios.editar'), validate(updateUserSchema), userController.update);
router.delete('/:userUuid', requirePermission('usuarios.eliminar'), userController.deactivate);

export default router;