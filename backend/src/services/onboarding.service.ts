import { prisma } from '@/config/database';
import { AuthenticatedRequestInterface } from '@/interface/authInterface';
import { AppError } from '@/utils/appError';

export interface OnboardingServiceInput {
  name: string;
  price: number;
}

export interface OnboardingScheduleInput {
  weekday: number;
  isClosed: boolean;
  openTime?: string | null;
  closeTime?: string | null;
}

export interface CompleteOnboardingInput {
  services: OnboardingServiceInput[];
  schedule: OnboardingScheduleInput[];
}

/**
 * Completa el onboarding obligatorio: crea el catálogo de servicios
 * y el horario de la sucursal PRINCIPAL de la empresa, y marca
 * company.onboardingCompletedAt. Todo en UNA sola transacción real
 * (no vía req.prisma, que envuelve cada query en su propia
 * mini-transacción separada — aquí sí necesitamos atomicidad real
 * entre las 3 operaciones).
 */
export async function completeOnboarding(
  req: AuthenticatedRequestInterface,
  data: CompleteOnboardingInput
): Promise<{ onboardingCompletedAt: string }> {
  if (!req.user?.companyId) {
    throw new AppError('Usuario sin empresa asignada', 403);
  }
  console.log(req.user);
  console.log(data);

  const companyId = BigInt(req.user.companyId);

  return prisma.$transaction(async tx => {
    // Contexto de tenant seteado UNA vez, para toda la transacción
    await tx.$executeRaw`SELECT set_config('app.current_company_id', ${companyId.toString()}, true)`;
    await tx.$executeRaw`SELECT set_config('app.is_super_admin', 'false', true)`;

    const mainBranch = await tx.branch.findFirst({ where: { isMain: true } });
    if (!mainBranch) {
      throw new AppError('No se encontró la sucursal principal de la empresa', 500);
    }
    console.log("EL MAIN BRANCH -->",mainBranch);

    await tx.service.createMany({
      data: data.services.map(s => ({
        branchId: mainBranch.id,
        name: s.name,
        price: s.price,
        isActive: true,
      })),
    });

    await tx.branchSchedule.createMany({
      data: data.schedule.map(d => ({
        branchId: mainBranch.id,
        weekday: d.weekday,
        isClosed: d.isClosed,
        openTime: d.isClosed ? null : d.openTime ?? null,
        closeTime: d.isClosed ? null : d.closeTime ?? null,
      })),
    });

    const now = new Date();
    await tx.company.update({
      where: { id: companyId },
      data: { onboardingCompletedAt: now },
    });

    return { onboardingCompletedAt: now.toISOString() };
  });
}