/**
 * Borra filas de refresh_tokens que ya no aportan valor de auditoría:
 * - Revocadas hace más de RETENTION_DAYS
 * - O expiradas (sin usar) hace más de RETENTION_DAYS
 */

import { prisma } from "@/config/database";
import { logger } from "@/config/logger";

const RETENTION_DAYS = 30;
export async function cleanupExpiredRefreshTokens(): Promise<{deleted: number}>{
    const cutoffDate = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const result = await prisma.$transaction(async tx => {
        await tx.$executeRaw`SELECT set_config('app.is_super_admin', 'true', true)`;

        return tx.refreshToken.deleteMany({ 
            where: {
                OR: [
                    {revokedAt: {lt: cutoffDate}},
                    {expiresAt: {lt: cutoffDate}, revokedAt: null},
                ]
            }
        })
    });
    
    logger.info(`Limpieza de refresh_tokens: ${result.count} filas eliminadas`);
    return {deleted: result.count};
}