import { authenticateToken } from "@/middleware/authMiddleware";
import { tenantContext } from "@/middleware/tenantContextMiddleware";
import { Router } from "express";
import * as boardStationController from '@/controllers/boardstationController';

const router = Router();

router.get('/', authenticateToken, tenantContext, boardStationController.list);

export default router;