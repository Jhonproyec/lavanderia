import { config } from "@/config/env";
import { logger } from "@/config/logger";
import { AuthenticatedRequestInterface } from "@/interface/authInterface";
import { registerCompany } from "@/services/auth.service";
import {Request, Response, NextFunction } from "express";
import * as loginService from '@/services/auth.service';
import { sendError, sendSuccess } from "@/utils/apiResponse";

const ACCESS_TOKEN_COOKIE = 'accessToken';
const REFRESH_TOKEN_COOKIE = 'refreshToken';

const cookieOptions = {
    httpOnly: true, 
    secure: config.COOKIE_SECURE, //true en producción (HTTPS), false en dev local
    sameSite: 'lax' as const //'lax', funciona para localhost:4200 -> localhost:3000 (mismo "site")
};

function setAuthCookies(res: Response, accessToken: string, refreshToken: string):void{
    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
        ...cookieOptions,
        maxAge: 15*60*1000,  //15 minutos 
        path: '/'
    });
    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, //7 días igual que JWT_REFRESH_EXPIRES_IN del .ENV,
        path: '/api/v1/auth', //El refresh token solo se manda a rutas de auth, no a todo el sitio
    });
}

function clearAuthCookies(res: Response): void{
    res.clearCookie(ACCESS_TOKEN_COOKIE, cookieOptions);
    res.clearCookie(REFRESH_TOKEN_COOKIE, {...cookieOptions, path: '/api/v1/auth'});
}

export async function register(req: AuthenticatedRequestInterface, res: Response, next: NextFunction){
    try {
        const result = await registerCompany(req.body);
        logger.info('Nueva empres registrada', {
            companyUuid: result.company.uuid,
            ownerEmail: result.user.email,
        });

        res.status(201).json({ 
            success: true, 
            message: 'Empresa registrada correctamente',
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function login(req: Request, res: Response, next: NextFunction):Promise<void>{
    try {
        const {email, password} = req.body;
        const result = await loginService.login(email, password, {
            userAgent: req.headers['user-agent'],
            ipAddress: req.ip
        });

        setAuthCookies(res, result.accessToken, result.refreshToken);
        logger.info('Login exitoso', {email: result.user.email});

        sendSuccess(res, { user: result.user }, 'Login exitoso');
    } catch (error) {
        next(error);
    }
}

export async function logout(req: Request, res: Response, next: NextFunction):Promise<void>{
    try {
        const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
        if(refreshToken){
            await loginService.logout(refreshToken);
        }
        clearAuthCookies(res);
    } catch (error) {
        next(error);
    }
}

export async function refresh(req: Request, res: Response, next: NextFunction):Promise<void>{
    try {
        const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
        if(!refreshToken){
            sendError(res, 'No hay sesión activa');
            return;
        }

        const result = await loginService.refreshTokens(refreshToken); 
        setAuthCookies(res, result.accessToken, result.refreshToken);

        sendSuccess(res, {user: result.user});
    } catch (error) {
        clearAuthCookies(res);
        next(error);
    }
}