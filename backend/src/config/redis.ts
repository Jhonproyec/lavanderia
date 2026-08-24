import Redis from 'ioredis';
import { config } from './env';
import { logger } from './logger';

export const redis = new Redis({
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    maxRetriesPerRequest: 2, //No bloquear request esperando reconexión indefinida
    retryStrategy: times => Math.min(times * 200, 2000),
});

redis.on('error', err => {
    logger.error("Error de conexión a Redis (caché): ", err.message);
});

redis.on('connect', () => {
    logger.info('Redis conectado (caché)');
})