import { Request } from 'express';
import { getScopedPrismaClient } from '@/config/scoped_prisma';


export interface JWTPayloadInterface {
    userId: string;      // BigInt interno del usuario, como string
    userUuid: string;
    email: string;
    role: string;         // nombre del rol, ej. "OWNER", "RECEPTIONIST"
    roleId: string;
    companyId: string | null; // BigInt interno de la empresa; null solo para SUPER_ADMIN

}

export interface RegisterUserDataInterface {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: number;
    departaments: Array<number> | null;
    comunidades: Array<number> | null;
    forms: Array<number>;
    dpi: string;
}

export interface LoginUserDataInterface {
    email: string;
    password: string;
}

export interface AuthTokensInterface {
    accessToken: string;
    refreshToken: string;
}

export interface UserPayloadInterface {
    idUser: number;
    email: string;
    firstName: string;
    lastName: string;
    rol: any;
    isActive?: boolean;
    forms?: any;
    deparaments?: Array<number> | null;
    comunidades?: Array<number> | null;
    access_global?: boolean;
    dpi: string;
}

// Lo que queda disponible en req.user tras pasar por authMiddleware
export interface AuthenticatedUserInterface {
    id: string;
    uuid: string;
    email: string;
    role: string;
    roleId: string;
    companyId: string | null;
}

export interface AuthenticatedRequestInterface extends Request {
    user?: AuthenticatedUserInterface;
    prisma?: ReturnType<typeof getScopedPrismaClient>;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: {
    uuid: string;
    name: string;
    email: string;
    role: string;
    roleId: string;
    companyId: string | null;
    onboardingCompleted: boolean;
    subscriptionStatus: string | null; 
    permissions: string[]
  };
}

export interface LoginMeta{
    userAgent?: string;
    ipAddress?: string;
}
