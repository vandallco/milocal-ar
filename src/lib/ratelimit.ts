import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

// Mock para desarrollo sin Redis o cuando faltan las variables de entorno
const mockRatelimit = {
  limit: async () => ({ success: true, limit: 100, remaining: 99, reset: Date.now() + 60000 })
} as any as Ratelimit;

/**
 * Rate Limiter Global (Upstash)
 */
export const apiRateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(20, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/api",
}) : mockRatelimit;

/**
 * FIX 1.7: Rate limiters para endpoints críticos
 */
export const authRateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/auth",
}) : mockRatelimit;

export const checkoutRateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/checkout",
}) : mockRatelimit;

export const webhookRateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(100, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/webhook",
}) : mockRatelimit;

export const genDescRateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "1 h"),
  analytics: true,
  prefix: "@upstash/ratelimit/gendesc",
}) : mockRatelimit;

export const reservationsCreateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/reservations_create",
}) : mockRatelimit;

export const ordersUpdateStatusLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(20, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/orders_update_status",
}) : mockRatelimit;

export const citiesLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(60, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/cities",
}) : mockRatelimit;

export const productosLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(60, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/productos",
}) : mockRatelimit;

export const geoResolveLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(30, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/geo_resolve",
}) : mockRatelimit;

export const offersCreateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/offers_create",
}) : mockRatelimit;

export const ordersCreateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/orders_create",
}) : mockRatelimit;

export const profileUpdateLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(5, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/profile_update",
}) : mockRatelimit;

export const apiGlobalLimit = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(100, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/api_global",
}) : mockRatelimit;

// Limitadores genéricos heredados para compatibilidad con el sistema anterior
export const authLimiter = authRateLimit;

export const createLimiter = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(10, "60 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/create_generic",
}) : mockRatelimit;

export const readLimiter = redis ? new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(30, "10 s"),
  analytics: true,
  prefix: "@upstash/ratelimit/read_generic",
}) : mockRatelimit;

/**
 * Función genérica de verificación para mayor claridad en el código
 * FIX-02: Ahora requiere la llave (ej: IP o WhatsApp) y el limiter específico.
 */
export async function checkRateLimit(key: string, limiter: Ratelimit) {
  try {
    const { success, limit, reset, remaining } = await limiter.limit(key);
    
    return {
      success,
      limit,
      reset,
      remaining,
      error: !success ? "Demasiados intentos. Por favor, intentá más tarde." : null
    };
  } catch (err) {
    console.error(`[RateLimit] Error al consultar Upstash Redis para la llave ${key}:`, err);
    // Bypass: En caso de error del servidor de Redis, no bloqueamos el acceso al sistema
    return {
      success: true,
      limit: 100,
      reset: Date.now() + 60000,
      remaining: 99,
      error: null
    };
  }
}


