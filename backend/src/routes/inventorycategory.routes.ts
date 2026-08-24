import { Router } from 'express';
import * as categoryController from '@/controllers/inventoryCategoryController';
import { authenticateToken } from '@/middleware/authMiddleware';
import { tenantContext } from '@/middleware/tenantContextMiddleware';
import { requirePermission } from '@/middleware/requirepermissionMiddleware';
import { validate } from '@/middleware/validationMiddleware';
import { saveInventoryCategorySchema } from '@/validators/inventoryCategoryValidators';

const router = Router();

router.use(authenticateToken, tenantContext);

router.get('/', requirePermission('inventario.ver'), categoryController.list);
router.post('/', requirePermission('inventario.gestionar_categorias'), validate(saveInventoryCategorySchema), categoryController.create);
router.patch('/:categoryUuid', requirePermission('inventario.gestionar_categorias'), validate(saveInventoryCategorySchema), categoryController.update);
router.delete('/:categoryUuid', requirePermission('inventario.gestionar_categorias'), categoryController.remove);

export default router; 