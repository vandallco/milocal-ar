import { Redis } from '@upstash/redis';
import { logger } from '@/lib/logger';


import { getSecret } from './secrets';

const redisUrl = getSecret('redisUrl');
const redisToken = getSecret('redisToken');

export const redis = redisUrl && redisToken 
  ? new Redis({
      url: redisUrl,
      token: redisToken,
    })
  : null;

export const CACHE_TTL = 300; // 5 minutos default

/**
 * Obtener un valor del caché
 */
export async function getCache<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    const data = await redis.get<T>(key);
    return data;
  } catch (err) {
    logger.error(`Error de Redis (GET) para ${key}:`, err);
    return null;
  }
}

/**
 * Guardar un valor en caché
 */
export async function setCache(key: string, value: any, ttlSeconds: number = CACHE_TTL): Promise<void> {
  if (!redis) return;
  try {
    await redis.setex(key, ttlSeconds, value);
  } catch (err) {
    logger.error(`Error de Redis (SETXT) para ${key}:`, err);
  }
}

/**
 * Borrar caché manual para invalidación
 */
export async function invalidateCache(keyPattern: string | string[]): Promise<void> {
  if (!redis) return;
  try {
    const keys = Array.isArray(keyPattern) ? keyPattern : [keyPattern];
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    logger.error(`Error invalidando caché de Redis para ${keyPattern}:`, err);
  }
}

