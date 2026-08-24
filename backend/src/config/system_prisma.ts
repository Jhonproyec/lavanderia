import { prisma } from "./database";

export function getSystemPrismaClient(){
    return prisma.$extends({      
        query: {
            $allOperations: async({args, query, operation, model}) =>{
                if(operation.startsWith('$')){
                    return query(args);
                }

                return prisma.$transaction(async tx => {
                    await tx.$executeRaw`SELECT set_config('app.current_company_id', '', true)`;
                    await tx.$executeRaw`SELECT set_config('app.is_super_admin', 'true', true)`;

                    const scopedModel = (tx as any)[model!.charAt(0).toLocaleLowerCase() + model!.slice(1)];
                    return scopedModel[operation](args);
                });
            }
        }
    })
}