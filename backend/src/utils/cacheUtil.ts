import { logger } from "@/config/logger";
import { redis } from "@/config/redis";

/**
 * TTLs con nombre — así cada servicio importa una intención
 * ("esto cambia poco") en vez de escribir un número mágico.
 * Ajusta los valores acá, en un solo lugar.
 */
export const CACHE_TTL = {
  /** Datos casi estáticos (catálogo de permisos/módulos). */
  LONG: parseEnvTtl(process.env.CACHE_TTL_LONG, 3600),        // 1 hora
  /** Datos que cambian ocasionalmente (permisos de un rol). */
  MEDIUM: parseEnvTtl(process.env.CACHE_TTL_MEDIUM, 900),     // 15 min
  /** Datos que cambian seguido pero aún vale la pena cachear un rato corto. */
  SHORT: parseEnvTtl(process.env.CACHE_TTL_SHORT, 60),        // 1 min
  /** Compatibilidad con tu variable original del .env. */
  DEFAULT: parseEnvTtl(process.env.DEFAULT_TTL, 900),
} as const;

function parseEnvTtl(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Caché genérico reutilizable, pensado para datos que cambian POCO
 * (catálogos, permisos de rol) — NUNCA para datos operativos que
 * cambian seguido (pedidos, mensajes, inventario).
 *
 * Resiliente: si Redis está caído o falla, se ejecuta `fetcher()`
 * directamente sin caché — el sistema sigue funcionando, solo más
 * lento, en vez de caerse por completo.
 */
export async function getOrSetCache<T>(
  key: string,
  ttlSeconds: number = CACHE_TTL.DEFAULT,
  fetcher: () => Promise<T>
): Promise<T> {
  try {
    const cached = await redis.get(key);
    if (cached !== null) {
      logger.debug(`Caché HIT: "${key}"`);
      return JSON.parse(cached) as T;
    }
    logger.debug(`Caché MISS: "${key}" (se consulta la base de datos)`);
  } catch (error) {
    logger.warn(`Caché: falló al leer "${key}", se continúa sin caché`, error);
  }

  const fresh = await fetcher();
  try {
    await redis.set(key, JSON.stringify(fresh), 'EX', ttlSeconds);
  } catch (error) {
    logger.warn(`Caché: falló al escribir "${key}"`, error);
  }

  return fresh;
}

export async function invalidateCache(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    logger.warn(`Caché: fallo al invalidar "${key}"`, error);
  }
}

/** Borra todas las claves que coincidan con un patrón (ej. "role:*:permissions"). */
export async function invalidateCachePattern(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (error) {
    logger.warn(`Caché: fallo al invalidar patrón "${pattern}"`, error);
  }
}