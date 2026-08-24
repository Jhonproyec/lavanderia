import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { AppError } from "@/utils/appError";
import { Response, NextFunction } from "express";

const BLOCKER_STATUSES = ['SUSPENDED', 'CANCELLED'];

/**
 * Bloquea rutas OPERATIVAS (pedidos, tablero, inventario, mensajería,
 * etc.) si la suscripción de la empresa está SUSPENDED o CANCELLED.
 *
 * Debe ir DESPUÉS de authenticateToken + tenantContext.
 *
 * NO se aplica a: /branches, /onboarding, /subscription — el dueño
 * necesita poder ver su estado de facturación y completar el
 * onboarding inicial incluso si está bloqueado, para poder resolver
 * su situación (pagar, contactar soporte, etc.).
 *
 * Responde 402 (Payment Required) — el código HTTP pensado
 * exactamente para este caso — con un `code` específico para que el
 * frontend lo distinga de un 401/403 normal y redirija a la pantalla
 * de "suscripción vencida" en vez de a login.
 */

export async function subscriptionGuard( 
    req: AuthenticatedRequestInterface,
    __: Response, 
    next: NextFunction
):Promise<void>{
    try{
        if(!req.user?.companyId){
            //SUPER_ADMIN u otro caso sin empresa: no aplica este guard
            next();
            return;
        }

        const subscription = await req.prisma!.subscription.findUnique({
            where: {companyId: BigInt(req.user.companyId)},
            select: {status: true},
        });

        if(subscription && BLOCKER_STATUSES.includes(subscription.status)){
            const error = new AppError(
                'Tu suscripción está suspendida. Contacta a soporte o pon tu pago al día.',
                402
            );
            (error as any).code ='SUBSCRIPTION_SUSPENDED';
            throw error;
        }
        next();
    }catch(error){
        next(error);
    }
}