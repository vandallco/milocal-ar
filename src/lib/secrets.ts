
/**
 * Utilidad para extraer secretos agrupados en una sola variable de Vercel
 * para sortear el límite del Plan Hobby (20 variables).
 */
export function getSecret(key: 'redisUrl' | 'redisToken' | 'cronSecret'): string | null {
  // 1. Intentar variable individual primero
  const envKey = {
    redisUrl: 'UPSTASH_REDIS_REST_URL',
    redisToken: 'UPSTASH_REDIS_REST_TOKEN',
    cronSecret: 'CRON_SECRET'
  }[key];

  if (process.env[envKey]) return process.env[envKey] as string;

  // 2. Si no existe, buscar en el paquete agrupado
  const bundled = process.env.MILOCAL_SECRET_CONFIG;
  if (!bundled) return null;

  try {
    const config = JSON.parse(bundled);
    return config[key] || null;
  } catch (e) {
    console.error("Error parseando MILOCAL_SECRET_CONFIG:", e);
    return null;
  }
}

