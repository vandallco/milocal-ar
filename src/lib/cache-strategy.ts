import { redis, getCache, setCache, invalidateCache } from '@/lib/redis';

/**
 * TTLs de caché por tipo de dato en segundos.
 * Diseñados para balancear frescura de datos con reducción de carga DB.
 */
export const CACHE_TTL = {
  // Catálogo y ofertas �?" cambian frecuentemente pero no cada segundo
  OFFERS_LIST: 60,             // 1 minuto
  OFFER_DETAIL: 120,           // 2 minutos
  CATEGORIES: 3600,            // 1 hora (casi nunca cambian)
  PRODUCTS: 300,               // 5 minutos
  SEARCH_RESULTS: 120,         // 2 minutos

  // Perfiles �?" cambian poco
  MAYORISTA_PROFILE: 600,      // 10 minutos
  MAYORISTA_TIENDA: 300,       // 5 minutos
  TIENDA_PUBLICA: 120,         // 2 minutos
  FOLLOWERS_COUNT: 300,        // 5 minutos

  // Métricas y analytics �?" tolerancia alta
  ANALYTICS_KPI: 300,          // 5 minutos
  ANALYTICS_CHARTS: 600,       // 10 minutos
  CREDIT_BALANCE: 30,          // 30 segundos (necesita ser fresco)

  // Catálogo público
  MAYORISTAS_LIST: 300,        // 5 minutos
  PROVINCES: 86400,            // 24 horas

  // Configuración del sistema
  SYSTEM_CONFIG: 3600,         // 1 hora
  DEMO_CONFIG: 3600,           // 1 hora
};

/**
 * Generar clave de caché con prefijo y parámetros.
 */
export function cacheKey(prefix: string, ...parts: (string | number | undefined | null)[]): string {
  const keyParts = parts.filter(p => p !== undefined && p !== null).map(String);
  return `milocal:${prefix}:${keyParts.join(':')}`;
}

/**
 * Función helper: obtener de caché o ejecutar query y cachear resultado.
 * Pattern: cache-aside (lazy loading).
 */
export async function cachedQuery<T>(
  key: string,
  ttl: number,
  queryFn: () => Promise<T>,
  forceRefresh = false
): Promise<T> {
  if (!redis || forceRefresh) {
    return queryFn();
  }

  // Intentar obtener de caché
  const cached = await getCache<T>(key);
  if (cached !== null && cached !== undefined) return cached;

  // Ejecutar query y cachear
  const result = await queryFn();
  await setCache(key, result, ttl);

  return result;
}

/**
 * Invalidar caché por patrón.
 * Ejemplo: invalidatePattern('offers') elimina milocal:offers:*
 */
export async function invalidatePattern(prefix: string): Promise<void> {
  if (!redis) return;
  try {
    // Si la versión de redis (Upstash) soporta del con patrones o claves,
    // o podemos buscar las llaves y eliminarlas. En Upstash Redis,
    // podemos usar scan o keys para buscar patrones.
    // Como el helper invalidateCache del proyecto original hace:
    // const keys = Array.isArray(keyPattern) ? keyPattern : [keyPattern];
    // if (keys.length > 0) { await redis.del(...keys); }
    // no soporta comodines '*' de forma nativa a menos que busquemos primero.
    // Para simplificar, si el prefix es simple, eliminamos la clave exacta,
    // o si usamos comodines y el helper nativo no lo hace, podemos hacer un keys() en redis:
    const pattern = `milocal:${prefix}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (e) {
    console.error(`[Cache] Error invalidando patrón milocal:${prefix}:*`, e);
  }
}

/**
 * Invalidaciones automáticas cuando se modifican datos.
 * Llamar desde las server actions después de mutations.
 */
export function invalidateOnMutation(type: 'offer' | 'product' | 'profile' | 'tienda' | 'credits' | 'order', id?: string): void {
  // Fire-and-forget �?" no bloquear la mutation
  const promises: Promise<void>[] = [];

  switch (type) {
    case 'offer':
      promises.push(invalidatePattern('offers'));
      promises.push(invalidatePattern('search'));
      if (id) promises.push(invalidateCache(`milocal:offer:${id}`));
      break;
    case 'product':
      promises.push(invalidatePattern('products'));
      break;
    case 'profile':
      if (id) {
        promises.push(invalidateCache(`milocal:profile:${id}`));
        promises.push(invalidateCache(`milocal:tienda:${id}`));
      }
      break;
    case 'tienda':
      promises.push(invalidatePattern('tienda'));
      promises.push(invalidatePattern('mayoristas'));
      break;
    case 'credits':
      if (id) promises.push(invalidateCache(`milocal:credits:${id}`));
      break;
    case 'order':
      promises.push(invalidatePattern('analytics'));
      break;
  }

  Promise.all(promises).catch(e => console.error('[Cache] Invalidation error:', e));
}

