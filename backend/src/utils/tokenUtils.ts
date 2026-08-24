import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { JWTPayloadInterface } from "@/interface/authInterface"
import { config } from '@/config/env';

/** Genera el access token (JWT firmado, corta duración). */
export function generateAccessToken(payload: JWTPayloadInterface): string {
    const options: jwt.SignOptions = { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] };
    return jwt.sign(payload, config.JWT_SECRET, options);
}

/**
 * Genera un refresh token opaco (no es un JWT, es un string aleatorio).
 * Se usa el string plano para la cookie del cliente, y su hash SHA-256
 * es lo único que se guarda en la base de datos.
 */

export function generateRefreshToken(): { token: string, tokenHash: string } {
    const token = crypto.randomBytes(48).toString('hex');
    const tokenHash = hashToken(token);
    return { token, tokenHash };
}

export function hashToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export function verifyToken(token: string): JWTPayloadInterface {
    return jwt.verify(token, config.JWT_SECRET) as unknown as JWTPayloadInterface;
}

/** Calcula la fecha de expiración del refresh token a partir de config (ej. "7d"). */
export function getRefreshTokenExpiryDate(): Date {
    const now = Date.now();
    const match = config.JWT_REFRESH_EXPIRES_IN.match(/^(\d+)([smhd])$/);
    if (!match) return new Date(now + 7 * 24 * 60 * 60 * 1000); // fallback: 7 días

    const value = Number(match[1]);
    const unit = match[2];
    const unitMs: Record<string, number> = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };
    return new Date(now + value * unitMs[unit]);

}

