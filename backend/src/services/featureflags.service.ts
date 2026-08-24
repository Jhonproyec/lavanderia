import { AuthenticatedRequestInterface } from "@/interface/authInterface";

export async function hasFeature( 
    req: AuthenticatedRequestInterface,
    featureKey: string
):Promise<boolean>{
    if(!req.user?.companyId) return false;

    const companyId = BigInt(req.user.companyId);

    const feature = await req.prisma!.feature.findUnique({where: {key: featureKey}});
    if(!feature || !feature.isActive) return false;

    // 1) excepción de empresa
    const override = await req.prisma!.companyFeatureOverride.findUnique( {
        where: {companyId_featureId: {companyId, featureId: feature.id}}
    });
    if(override) return override.enabled;

    // 2 lo que trae el plan actual
    const subcription = await req.prisma!.subscription.findUnique( {
        where: {companyId}
    });
    if(!subcription) return false;

    const planFeature = await req.prisma?.planFeature.findUnique( {
        where: {planId_featureId: {planId: subcription.planId, featureId: feature.id}}
    });
    return planFeature?.enabled ?? false;
}

/** Devuelve la lista de "keys" de todas las funciones habilitadas para la empresa. */
export async function getEnabledFeatureKeys(req: AuthenticatedRequestInterface):Promise<string[]>{
    if(!req.user?.companyId) return [];

    const companyId = BigInt(req.user.companyId);

    const allFeatures = await req.prisma!.feature.findMany({where: {isActive: true}});
    const subcripction = await req.prisma!.subscription.findUnique({where: {companyId}});

    const [overrides, planFeatures] = await Promise.all([ 
        req.prisma!.companyFeatureOverride.findMany({where: {companyId}}),
        subcripction 
            ? req.prisma!.planFeature.findMany({where: {planId: subcripction.planId}})
            : Promise.resolve([])
    ]);

    const overrideMap = new Map(overrides.map(o => [o.featureId.toString(), o.enabled]));
    const planMap = new Map(planFeatures.map(p => [p.featureId.toString(), p.enabled]));

    return allFeatures.filter(f => {
        const key = f.id.toString();
        if(overrideMap.has(key)) return overrideMap.get(key);
        return planMap.get(key) ?? false;
    }).map(f => f.key);
}