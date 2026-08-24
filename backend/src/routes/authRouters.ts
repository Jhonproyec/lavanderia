import { Router } from "express";
import { registerCompanySchema } from "@/validators/authValidators";
import * as authController from '@/controllers/authController';
import { validate } from "@/middleware/validationMiddleware";
import { loginSchema } from "@/schemas/validation.schemas";

const router = Router();

router.post('/register', validate(registerCompanySchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);


export default router;