import { Router } from 'express';
import * as roleController from '@/controllers/roleController';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';
import { requirePermission } from '@/middleware/requirepermissionMiddleware';
import { validate } from '@/middleware/validationMiddleware';
import { createRoleSchema, updateRoleSchema } from '@/validators/roleValidators';

const router = Router();

router.use(authenticateToken, tenantContext);

router.get('/catalog', roleController.catalog); // cualquier usuario autenticado puede leer el catálogo (para armar el form)
router.get('/', roleController.list);
router.get('/:roleUuid', requirePermission('configuracion.roles'), roleController.detail);
router.post('/', requirePermission('configuracion.roles'), validate(createRoleSchema), roleController.create);
router.patch('/:roleUuid', requirePermission('configuracion.roles'), validate(updateRoleSchema), roleController.update);
router.delete('/:roleUuid', requirePermission('configuracion.roles'), roleController.remove);

export default router;