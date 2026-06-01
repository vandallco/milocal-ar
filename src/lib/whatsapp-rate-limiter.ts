// src/lib/whatsapp-rate-limiter.ts
import { redis } from '@/lib/redis';

// Si Redis no está disponible, no limitar (modo desarrollo)
const USE_REDIS = !!redis;

interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

/**
 * Configuración para el rate limiter global.
 * Max 40 msg/seg.
 */
const GLOBAL_BUCKET_KEY = 'wa:rate:global';
const GLOBAL_BUCKET_CAPACITY = 40;
const GLOBAL_REFILL_PER_SEC = 40;

/**
 * Configuración para el rate limiter por número de destino.
 * Max 1 msg/seg.
 */
const DEST_BUCKET_PREFIX = 'wa:rate:dest:';
const DEST_BUCKET_CAPACITY = 1;
const DEST_REFILL_PER_SEC = 1;

// Fallback local en memoria
class LocalTokenBucket {
  private buckets: Record<string, { tokens: number; lastRefill: number }> = {};

  checkLimit(key: string, capacity: number, refillRate: number): RateLimitResult {
    const now = Date.now();
    const nowSec = Math.floor(now / 1000);
    
    if (!this.buckets[key]) {
      this.buckets[key] = { tokens: capacity - 1, lastRefill: nowSec };
      return { allowed: true, retryAfterMs: 0 };
    }

    const bucket = this.buckets[key];
    const elapsed = nowSec - bucket.lastRefill;
    const refilled = Math.min(capacity, bucket.tokens + elapsed * refillRate);

    if (refilled > 0) {
      this.buckets[key] = { tokens: refilled - 1, lastRefill: nowSec };
      return { allowed: true, retryAfterMs: 0 };
    }

    const retryAfterMs = Math.ceil((1 / refillRate) * 1000);
    return { allowed: false, retryAfterMs };
  }
}

const localBucket = new LocalTokenBucket();

/**
 * Verificar si se puede enviar un mensaje (global + por destino).
 * Si se permite, consume 1 token de cada bucket.
 */
export async function canSendWhatsApp(to: string): Promise<RateLimitResult> {
  if (!USE_REDIS) {
    const globalCheck = localBucket.checkLimit(GLOBAL_BUCKET_KEY, GLOBAL_BUCKET_CAPACITY, GLOBAL_REFILL_PER_SEC);
    if (!globalCheck.allowed) return globalCheck;

    return localBucket.checkLimit(`${DEST_BUCKET_PREFIX}${to}`, DEST_BUCKET_CAPACITY, DEST_REFILL_PER_SEC);
  }

  try {
    const globalResult = await checkTokenBucket(GLOBAL_BUCKET_KEY, GLOBAL_BUCKET_CAPACITY, GLOBAL_REFILL_PER_SEC);
    if (!globalResult.allowed) {
      return { allowed: false, retryAfterMs: globalResult.retryAfterMs };
    }

    const destResult = await checkTokenBucket(`${DEST_BUCKET_PREFIX}${to}`, DEST_BUCKET_CAPACITY, DEST_REFILL_PER_SEC);
    if (!destResult.allowed) {
      return { allowed: false, retryAfterMs: destResult.retryAfterMs };
    }

    return { allowed: true, retryAfterMs: 0 };
  } catch (error) {
    console.error('[WhatsApp Rate Limiter] Error en Redis, usando fallback local:', error);
    const globalCheck = localBucket.checkLimit(GLOBAL_BUCKET_KEY, GLOBAL_BUCKET_CAPACITY, GLOBAL_REFILL_PER_SEC);
    if (!globalCheck.allowed) return globalCheck;

    return localBucket.checkLimit(`${DEST_BUCKET_PREFIX}${to}`, DEST_BUCKET_CAPACITY, DEST_REFILL_PER_SEC);
  }
}

/**
 * Token bucket implementation con Redis.
 * Capacidad fija, se rellena a rate constante.
 */
async function checkTokenBucket(
  key: string,
  capacity: number,
  refillRate: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const nowSec = Math.floor(now / 1000);

  // Obtener estado actual del bucket
  const raw = await redis!.get<string>(key);

  if (!raw) {
    // Primer uso: inicializar bucket con (capacidad - 1) tokens
    await redis!.set(key, JSON.stringify({ tokens: capacity - 1, lastRefill: nowSec }), { ex: 120 });
    return { allowed: true, retryAfterMs: 0 };
  }

  // Parsear el estado del bucket
  const bucket = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const elapsed = nowSec - bucket.lastRefill;
  const refilled = Math.min(capacity, bucket.tokens + elapsed * refillRate);

  if (refilled > 0) {
    // Consumir 1 token y guardar
    await redis!.set(key, JSON.stringify({ tokens: refilled - 1, lastRefill: nowSec }), { ex: 120 });
    return { allowed: true, retryAfterMs: 0 };
  }

  // No hay tokens �?" calcular cuánto hay que esperar
  const retryAfterMs = Math.ceil((1 / refillRate) * 1000);
  return { allowed: false, retryAfterMs };
}

/**
 * Esperar hasta que se pueda enviar.
 * Usa polling cada 500ms con timeout de 30 segundos.
 */
export async function waitForRateLimit(to: string, timeoutMs: number = 30000): Promise<boolean> {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const result = await canSendWhatsApp(to);
    if (result.allowed) return true;

    await new Promise(resolve => setTimeout(resolve, Math.min(result.retryAfterMs, 500)));
  }

  return false;
}

