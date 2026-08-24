import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { AppError } from '@/utils/appError';
import { todayUTC, diffInDays } from '@/utils/dateUtil';
import { getEnabledFeatureKeys } from '@/services/featureflags.service';

export interface SubscriptionStatusResult {
  status: string;
  planName: string;
  currentPeriodEnd: string | null; // null = licencia sin expiración
  daysRemaining: number | null;    // si está por vencer (TRIALING/ACTIVE)
  overdueDays: number | null;      // si ya venció (OVERDUE)
  isLifetime: boolean;
  features: string[];
}

export async function getMySubscriptionStatus(
  req: AuthenticatedRequestInterface
): Promise<SubscriptionStatusResult> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }

  const subscription = await req.prisma!.subscription.findUnique({
    where: { companyId: BigInt(req.user.companyId) },
    include: { plan: true },
  });

  if (!subscription) {
    throw new AppError('No se encontró suscripción para esta empresa', 404);
  }

  const isLifetime = subscription.currentPeriodEnd === null;

  let daysRemaining: number | null = null;
  let overdueDays: number | null = null;

  if (!isLifetime && subscription.currentPeriodEnd) {
    const today = todayUTC();
    const periodEnd = new Date(
      Date.UTC(
        subscription.currentPeriodEnd.getUTCFullYear(),
        subscription.currentPeriodEnd.getUTCMonth(),
        subscription.currentPeriodEnd.getUTCDate()
      )
    );
    const diff = diffInDays(today, periodEnd); // positivo = faltan días, negativo = ya pasó

    if (subscription.status === 'TRIALING' || subscription.status === 'ACTIVE') {
      daysRemaining = diff >= 0 ? diff : 0;
    } else if (subscription.status === 'OVERDUE') {
      overdueDays = diff < 0 ? Math.abs(diff) : 0;
    }
  }

  const features = await getEnabledFeatureKeys(req);

  return {
    status: subscription.status,
    planName: subscription.plan.name,
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString().split('T')[0] ?? null,
    daysRemaining,
    overdueDays,
    isLifetime,
    features,
  };
}