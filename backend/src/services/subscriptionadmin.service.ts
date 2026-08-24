import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { AppError } from "@/utils/appError";
import { addMonthsUTC, todayUTC } from "@/utils/dateUtil";

export interface CompanySubscriptionRow{
    companyUuid: string;
    companyName: string;
    planName: string;
    status: string;
    currentPeriodEnd: string | null;
    isLifetime: boolean;
}

// Lista todas las empresas con su estado de suscripción (solo SUPER_ADMIN, vía bypass de RLS)
export async function listCompaniesSubscriptions(
    req:AuthenticatedRequestInterface
):Promise<CompanySubscriptionRow[]>{
    const companies = await req.prisma!.company.findMany({ 
        include: {subscription: {include: {plan: true}}},
        orderBy: {createdAt: 'desc'}
    });

    return companies.map(c => ({
        companyUuid: c.uuid,
        companyName: c.name,
        planName: c.subscription?.plan.name ?? '--',
        status: c.subscription?.status ?? 'SIN_SUSCRIPCION',
        currentPeriodEnd: c.subscription?.currentPeriodEnd?.toISOString().split('T')[0] ?? null,
        isLifetime: !!c.subscription && c.subscription.currentPeriodEnd === null
    }));
}

async function getSubscriptionOrThrow(req: AuthenticatedRequestInterface, companyUuid:string){
    const company = await req.prisma!.company.findUnique({where: {uuid: companyUuid}});
    if(!company) throw new AppError('Empresa no encontrada', 404);

    const subscription = await req.prisma!.subscription.findUnique({where: {companyId: company.id}});
    if(!subscription) throw new AppError('Esta empresa no tiene suscripción', 404);

    return {company, subscription};
}

/**
 * Marca como pagado: extiende currentPeriodEnd por `months` meses
 * (desde la fecha que sea mayor entre hoy y el vencimiento actual —
 * así un pago anticipado se ACUMULA en vez de desperdiciarse), y
 * pasa el estado a ACTIVE.
 */
export async function markAdPaid( 
    req: AuthenticatedRequestInterface,
    companyUuid: string, 
    months: number
):Promise<{currentPeriodEnd: string}>{
    if(months < 1) throw new AppError('El número de meses debe ser al menos 1', 400);

    const {subscription} = await getSubscriptionOrThrow(req, companyUuid);

    const today = todayUTC();
    const base = subscription.currentPeriodEnd && subscription.currentPeriodEnd > today
        ? subscription.currentPeriodEnd 
        : today;
    
    const newPeriodEnd = addMonthsUTC(base, months);
    await req.prisma!.subscription.update( {
        where: {id: subscription.id},
        data: {
            status: 'ACTIVE',
            currentPeriodEnd: newPeriodEnd,
            lastPaymentAt: new Date(),
            markedPaidByUser: req.user?.id ? BigInt(req.user.id) : null,
        },
    });

    return {currentPeriodEnd: newPeriodEnd.toISOString().split('T')[0]};
}

/** Suspende manualmente (ej. cliente pidió cancelar, o abuso). */
export async function suspendSubscription(
  req: AuthenticatedRequestInterface,
  companyUuid: string
): Promise<void> {
  const { subscription } = await getSubscriptionOrThrow(req, companyUuid);
  await req.prisma!.subscription.update({
    where: { id: subscription.id },
    data: { status: 'SUSPENDED' },
  });
}

/** Reactiva sin cambiar la fecha de vencimiento (ej. se suspendió por error). */
export async function reactivateSubscription(
  req: AuthenticatedRequestInterface,
  companyUuid: string
): Promise<void> {
  const { subscription } = await getSubscriptionOrThrow(req, companyUuid);
  await req.prisma!.subscription.update({
    where: { id: subscription.id },
    data: { status: 'ACTIVE' },
  });
}

/** Licencia sin expiración: currentPeriodEnd = null, ACTIVE para siempre hasta que se desactive a mano. */
export async function setLifetimeLicense(
  req: AuthenticatedRequestInterface,
  companyUuid: string
): Promise<void> {
  const { subscription } = await getSubscriptionOrThrow(req, companyUuid);
  await req.prisma!.subscription.update({
    where: { id: subscription.id },
    data: {
      status: 'ACTIVE',
      currentPeriodEnd: null,
      lastPaymentAt: new Date(),
      markedPaidByUser: req.user?.id ? BigInt(req.user.id) : null,
    },
  });
}