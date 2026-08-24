import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { hasFeature } from "@/services/featureflags.service";
import { AppError } from "@/utils/appError";
import { NextFunction } from "express";

export function requireFeature(featureKey: string){
    return async(req: AuthenticatedRequestInterface, __: Response, next: NextFunction):Promise<void> => {
        try{
            const enabled = await hasFeature(req, featureKey);
            if(!enabled){
                throw new AppError(`Esta función (${featureKey}) no está disponible en tu plan actual`, 403);
            }
            next();
        }catch(error){
            next(error);
        }
    }
}