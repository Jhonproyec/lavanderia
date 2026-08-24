import { Response, NextFunction } from 'express';
// import { AuthenticatedRequestInterface } from '@/interface/authInterface';
// import { getScopedPrismaClient } from '@/config/scopedPrisma';
import { AppError } from '@/utils/appError';
import { logger } from '@/config/logger';
import { getScopedPrismaClient } from '@/config/scoped_prisma';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';

/**
 * Debe ejecutarse SIEMPRE después de authenticateToken.
 *
 * Cuelga en `req.prisma` un cliente Prisma "con alcance de tenant"
 * (ver src/config/scopedPrisma.ts). A partir de este middleware,
 * TODOS los controllers deben usar `req.prisma`, nunca el `prisma`
 * global importado directo — de lo contrario Row-Level Security no
 * se aplica y se pierde el aislamiento entre empresas.
 */
export const tenantContext = (
  req: AuthenticatedRequestInterface,
  __: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError('Usuario no autenticado', 401));
    return;
  }

  const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
  const companyId = req.user.companyId;

  if (!isSuperAdmin && !companyId) {
    logger.error('Usuario sin companyId y sin rol SUPER_ADMIN', { userId: req.user.id });
    next(new AppError('Usuario sin empresa asignada', 403));
    return;
  }

  req.prisma = getScopedPrismaClient({ companyId, isSuperAdmin });
  next();
};