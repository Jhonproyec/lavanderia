import { prisma } from '@/config/database';
import { config } from '@/config/env';
import { logger } from '@/config/logger';
import { todayUTC } from '@/utils/dateUtil';

const GRACE_DAYS = config.GRACE_DAYS;

/**
 * Transiciones automáticas de estado de suscripción:
 *   TRIALING/ACTIVE -> OVERDUE   cuando currentPeriodEnd ya pasó
 *   OVERDUE         -> SUSPENDED cuando pasaron GRACE_DAYS desde currentPeriodEnd
 *
 * Las suscripciones con currentPeriodEnd = NULL (licencia sin
 * expiración) se ignoran por completo.
 */
export async function runSubscriptionTransitions(): Promise<{
  movedToOverdue: number;
  movedToSuspended: number;
}> {
  const today = todayUTC();
  const graceCutoff = new Date(today);
  graceCutoff.setUTCDate(graceCutoff.getUTCDate() - GRACE_DAYS);

  return prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT set_config('app.is_super_admin', 'true', true)`;

    const overdueResult = await tx.subscription.updateMany({
      where: {
        status: { in: ['TRIALING', 'ACTIVE'] },
        currentPeriodEnd: { not: null, lt: today },
      },
      data: { status: 'OVERDUE' },
    });

    const suspendedResult = await tx.subscription.updateMany({
      where: {
        status: 'OVERDUE',
        currentPeriodEnd: { not: null, lt: graceCutoff },
      },
      data: { status: 'SUSPENDED' },
    });

    logger.info('Transiciones de suscripción ejecutadas', {
      movedToOverdue: overdueResult.count,
      movedToSuspended: suspendedResult.count,
    });

    return {
      movedToOverdue: overdueResult.count,
      movedToSuspended: suspendedResult.count,
    };
  });
}