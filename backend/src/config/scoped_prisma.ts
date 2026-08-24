import { prisma } from "./database";

export interface TenantContext {
    companyId: string | null;
    isSuperAdmin: boolean;
}

/**
 * Devuelve un cliente Prisma "con alcance de tenant": cada query que se
 * ejecute a través de él corre dentro de una transacción de una sola
 * query (`$transaction`) que primero setea las variables de sesión de
 * Postgres (`app.current_company_id`, `app.is_super_admin`) y luego
 * ejecuta la query real — garantizando que ambas corran en la MISMA
 * conexión física, requisito indispensable para que Row-Level Security
 * funcione correctamente con un pool de conexiones.
 */

export function getScopedPrismaClient(ctx: TenantContext) {
    return prisma.$extends({
        query: {
            $allOperations: async ({ args, query, operation, model }) => {
                if (operation.startsWith('$')) {
                    return query(args);
                }

                return prisma.$transaction(async tx => {
                    await tx.$executeRaw`SELECT set_config('app.current_company_id', ${ctx.companyId ?? ''}, true)`;
                    await tx.$executeRaw`SELECT set_config('app.is_super_admin', ${ctx.isSuperAdmin ? 'true' : 'false'}, true)`;

                    // Reconstruye la query original pero ejecutándola sobre `tx`
                    // (la conexión ya "cargada" con el contexto de tenant)
                    const scopedModel =(tx as any)[model!.charAt(0).toLowerCase() + model!.slice(1)];
                    return scopedModel[operation](args);
                })
            }
        }
    })
}