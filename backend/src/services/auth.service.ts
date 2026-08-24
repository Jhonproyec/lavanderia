import { prisma } from "@/config/database";
import bcrypt from 'bcryptjs';
import { RegisterCompanyRequestInterface, RegisterCompanyResponseInterface } from "@/interface/companyInterface";
import { AppError } from "@/utils/appError";
import { config } from "@/config/env";
import { JWTPayloadInterface, LoginMeta, LoginResult } from "@/interface/authInterface";
import { getSystemPrismaClient } from "@/config/system_prisma";
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiryDate, hashToken } from "@/utils/tokenUtils";
import { getRolePermissionCodes } from "./permissions.service";


const OWNER_ROLE_NAME = 'PROPIETARIO';

export async function registerCompany(
    data: RegisterCompanyRequestInterface
): Promise<RegisterCompanyResponseInterface> {
    return prisma.$transaction(async tx => {
        // Se activa el bypass de RLS SOLO dentro de esta transacción:
        // no existe todavía un company_id de sesión porque estamos
        // creando la empresa misma.

        await tx.$executeRaw`SELECT set_config('app.current_company_id', '', true)`;
        await tx.$executeRaw`SELECT set_config('app.is_super_admin', 'true', true)`;

        //1 email único a nivel de toda la platagorma (User.mail)
        const existingUser = await tx.user.findUnique({
            where: { email: data.ownerEmail }
        });
        if (existingUser) {
            throw new AppError('Ya existe una cuenta registrada con este correo', 409);
        }

        // 2 rol de sistema owner 
        const ownerRole = await tx.role.findFirst({
            where: { name: OWNER_ROLE_NAME, isSystem: true, companyId: null }
        });
        if (!ownerRole) {
            throw new AppError('Error al crear el usuario rol no encontrado, verifica que el seed se haya encontrado', 500);
        }

        // 3 Crear la empresa
        const company = await tx.company.create({
            data: {
                name: data.companyName,
                phone: data.companyPhone || null,
                email: data.companyEmail || null,
                address: data.companyAddress || null
            },
        });

        // 3.1 Suscripción de prueba 14 días, sobre el plan por defecto
        const defaultPlan = await tx.plan.findFirst({
            where: { name: 'Básico', isActive: true }
        });

        if (!defaultPlan) {
            throw new AppError('Plan por defecto no encontrado, verifica que el seed inicial se haya ejecutado', 500);
        }

        const TRIAL_DAYS = 14;
        const now = new Date();
        const trialEnd = new Date(Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + TRIAL_DAYS
        ));

        await tx.subscription.create({
            data: {
                companyId: company.id,
                planId: defaultPlan.id,
                status: 'TRIALING',
                paymentMethod: 'manual',
                currentPeriodEnd: trialEnd,
            }
        });


        // 4) Crear primera sucursal (marcada como principal)
        const branch = await tx.branch.create({
            data: {
                companyId: company.id,
                name: data.branchName,
                address: data.branchAddress,
                phone: data.branchPhone,
                isMain: true,
            }
        });

        // 5) Estaciones por defecto del tablero -cada empresa nueva empieza con estas
        const DEFAULT_STATIONS = [
            { key: 'washing', label: 'Lavando', icon: 'local_laundry_service', color: '#11d4c4', position: 0 },
            { key: 'drying', label: 'Secando', icon: 'dry', color: '#0ea5e9', position: 1 },
            { key: 'ironing', label: 'Planchando', icon: 'iron', color: '#f59e0b', position: 2 },
            { key: 'folding', label: 'Doblando', icon: 'crop_free', color: '#8b5cf6', position: 3 },
            { key: 'packaged', label: 'Empaquetado', icon: 'package_2', color: '#10b981', position: 4 },
        ];
        await tx.boardStation.createMany({
            data: DEFAULT_STATIONS.map(s => ({
                 branchId: branch.id,
                key: s.key,
                label: s.label,
                icon: s.icon,
                color: s.color,
                position: s.position,
            })),
        });

        const passwordHash = await bcrypt.hash(data.ownerPassword, config.BCRYPT_SALT_ROUNDS);

        const user = await tx.user.create({
            data: {
                companyId: company.id,
                roleId: ownerRole.id,
                name: data.ownerName,
                email: data.ownerEmail,
                passwordHash,
                phone: data.ownerPhone || null,
            },
        });

        return {
            company: { uuid: company.uuid, name: company.name },
            branch: { uuid: branch.uuid, name: branch.name },
            user: {
                uuid: user.uuid,
                name: user.name,
                email: user.email,
                role: OWNER_ROLE_NAME,
            },
            subscription: {
                status: 'TRIALING',
                trialEndsAt: trialEnd.toISOString(),
            },
        };
    })
}


/**
 * El login ocurre ANTES de tener contexto de tenant (no sabemos
 * todavía a qué empresa pertenece quien intenta entrar), así que usa
 * el cliente de sistema (bypass RLS) para poder buscar el usuario por
 * email a través de TODAS las empresas.
 */
export async function login(
    email: string,
    password: string,
    meta: LoginMeta = {}
): Promise<LoginResult> {
    const systemPrisma = getSystemPrismaClient();

    const user = await systemPrisma.user.findUnique({
        where: { email },
        include: { role: true, company: { include: { subscription: true } } },
    });

    if (!user || !user.isActive) {
        throw new AppError('Credenciales inválidas', 401);
    }

    // Los DRIVER no tienen rol de sistema — no pueden entrar al sistema web
    if (!user.role) {
        throw new AppError('Este usuario no tiene acceso al sistema', 403);
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
        throw new AppError('Credenciales inválidas', 401);
    }

    const permissions = await getRolePermissionCodes(systemPrisma, user.role.id);

    const payload: JWTPayloadInterface = {
        userId: user.id.toString(),
        userUuid: user.uuid,
        email: user.email,
        role: user.role.name,
        roleId: user.role.id.toString(),
        companyId: user.companyId?.toString() ?? null,
        // branchId ya no va aquí — un usuario puede tener varias sucursales;
        // la sucursal activa se maneja por header en cada request, no en el JWT
    };

    const accessToken = generateAccessToken(payload);
    const { token: refreshToken, tokenHash } = generateRefreshToken();

    await systemPrisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash,
            expiresAt: getRefreshTokenExpiryDate(),
            userAgent: meta.userAgent?.slice(0, 255),
            ipAddress: meta.ipAddress?.slice(0, 45),
        },
    });

    await systemPrisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    });

    return {
        accessToken,
        refreshToken,
        user: {
            uuid: user.uuid,
            name: user.name,
            email: user.email,
            role: user.role.name,
            roleId: payload.roleId,
            companyId: payload.companyId,
            onboardingCompleted: user.companyId === null || !!user.company?.onboardingCompletedAt,
            subscriptionStatus: user.company?.subscription?.status ?? null,
            permissions: permissions
        },
    };
}

/**
 * Rota el refresh token: valida el actual, lo revoca, y emite un
 * access token + refresh token nuevos. Si el token recibido ya estaba
 * revocado (indicio de que fue robado y reusado), se revocan TODAS
 * las sesiones del usuario por seguridad.
 */
export async function refreshTokens(refreshTokenPlain: string): Promise<LoginResult> {
    const systemPrisma = getSystemPrismaClient();
    const tokenHash = hashToken(refreshTokenPlain);

    const stored = await systemPrisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { include: { role: true, company: { include: { subscription: true } } } } },
    });

    if (!stored) {
        throw new AppError('Sesión inválida', 401);
    }

    if (stored.revokedAt) {
        await systemPrisma.refreshToken.updateMany({
            where: { userId: stored.userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        throw new AppError('Sesión inválida, por favor inicia sesión de nuevo', 401);
    }

    if (stored.expiresAt < new Date()) {
        throw new AppError('Sesión expirada, por favor inicia sesión de nuevo', 401);
    }

    const user = stored.user;
    if (!user.isActive) {
        throw new AppError('Usuario inactivo', 401);
    }

    // Los DRIVER no tienen rol de sistema — no pueden refrescar sesión web
    if (!user.role) {
        throw new AppError('Este usuario no tiene acceso al sistema', 403);
    }

    await systemPrisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
    });

    const permissions = await getRolePermissionCodes(systemPrisma, user.role.id);

    const payload: JWTPayloadInterface = {
        userId: user.id.toString(),
        userUuid: user.uuid,
        email: user.email,
        role: user.role.name,
        roleId: user.role.id.toString(),
        companyId: user.companyId?.toString() ?? null,
    };

    const accessToken = generateAccessToken(payload);
    const { token: newRefreshToken, tokenHash: newTokenHash } = generateRefreshToken();

    await systemPrisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash: newTokenHash,
            expiresAt: getRefreshTokenExpiryDate(),
            userAgent: stored.userAgent,
            ipAddress: stored.ipAddress,
        },
    });

    return {
        accessToken,
        refreshToken: newRefreshToken,
        user: {
            uuid: user.uuid,
            name: user.name,
            email: user.email,
            role: user.role.name,
            roleId: payload.roleId,
            companyId: payload.companyId,
            onboardingCompleted: user.companyId === null || !!user.company?.onboardingCompletedAt,
            subscriptionStatus: user.company?.subscription?.status ?? null,
            permissions: permissions
        },
    };
}

/** Revoca un refresh token específico (logout de esta sesión/dispositivo). */
export async function logout(refreshTokenPlain: string): Promise<void> {
    const systemPrisma = getSystemPrismaClient();
    const tokenHash = hashToken(refreshTokenPlain);

    await systemPrisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}