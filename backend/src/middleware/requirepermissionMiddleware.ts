/**
 * Middleware factory: bloquea una ruta si el usuario no tiene el
 * permiso indicado. Debe ir DESPUÉS de authenticateToken +
 * tenantContext.
 *
 * Usa req.user.roleId (viaja directo en el JWT) — NO busca el rol
 * por nombre, para evitar ambigüedad si existieran roles con
 * nombres coincidentes en distintos contextos.
 *
 * Uso:
 *   router.delete('/:id', authenticateToken, tenantContext, requirePermission('reception.delete'), controller.remove);
 */

import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { getRolePermissionCodes } from "@/services/permissions.service";
import { AppError } from "@/utils/appError";
import { Response, NextFunction } from "express";

export function requirePermission(permissionCode: string){
    return async( 
        req: AuthenticatedRequestInterface,
        __: Response, 
        next: NextFunction
    ):Promise<void> => {
        try {
            if(!req.user?.roleId){
                throw new AppError('No tienes permiso para realizar esta acción', 403);
            }

            const codes = await getRolePermissionCodes(req.prisma!, BigInt(req.user.roleId));

            if(!codes.includes(permissionCode)){
                throw new AppError('No tienes permiso para realizar esta acción', 403);
            }
            next();
        } catch (error) {
            next(error);
        }
    }
}