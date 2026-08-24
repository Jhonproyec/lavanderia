import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { AppError } from "@/utils/appError";
import {Response, NextFunction } from "express";

export function requireSuperAdmin( 
    req: AuthenticatedRequestInterface,
    __: Response, 
    next: NextFunction
):void{
    if(req.user?.role !== 'SUPER_ADMIN'){
        next(new AppError('No tienes permiso para acceder a este recurso', 403));
        return;
    }
    next();
}