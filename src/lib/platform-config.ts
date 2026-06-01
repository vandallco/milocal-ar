// src/lib/platform-config.ts

import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

const DEFAULT_CONFIG = {
  COMMISSION_RATE: 0.005,
  FREE_SHIPPING_FROM: 50000,
  MIN_PURCHASE: 0,
  MAX_SEARCH_RADIUS_KM: 100,
  INACTIVE_DAYS_WARNING: 30,
  INACTIVE_DAYS_SUSPEND: 90,
  ORDER_AUTO_ACCEPT_HOURS: 72,
  ORDER_TIMEOUT_HOURS: 24,
  DISPUTE_RESPONSE_HOURS: 48,
  SENA_MIN_PERCENTAGE: 0.03,
  SENA_MAX_PERCENTAGE: 0.10,
  SENA_DEFAULT_PERCENTAGE: 0.07,
  LOW_STOCK_ALERT_THRESHOLD: 10,
  PLAN_PRICE_BRONCE: 15000,
  PLAN_PRICE_PLATA: 35000,
  PLAN_PRICE_ORO: 75000,
  // Precios de slots de ofertas flash (FIX-NEW-04)
  PREMIUM_SLOT_PRICE: 15000,
  SECONDARY_SLOT_PRICE: 8000,
};

type ConfigKey = keyof typeof DEFAULT_CONFIG;

let configCache: Record<string, string> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

async function loadConfig(): Promise<Record<string, string>> {
  if (configCache && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return configCache;
  }
  try {
    const configs = await prisma.systemConfig.findMany({
      where: { key: { in: Object.keys(DEFAULT_CONFIG) } },
    });
    configCache = Object.fromEntries(configs.map(c => [c.key, c.value]));
    cacheTimestamp = Date.now();
    return configCache;
  } catch (error) {
    logger.error({ error }, 'Error loading platform config, using defaults');
    return Object.fromEntries(
      Object.entries(DEFAULT_CONFIG).map(([k, v]) => [k, String(v)])
    );
  }
}

export async function getPlatformConfig<K extends ConfigKey>(key: K): Promise<typeof DEFAULT_CONFIG[K]> {
  const configs = await loadConfig();
  const raw = configs[key];
  if (raw === undefined) return DEFAULT_CONFIG[key];
  const defaultVal = DEFAULT_CONFIG[key];
  if (typeof defaultVal === 'number') {
    return Number(raw) as any as typeof DEFAULT_CONFIG[K];
  }
  return raw as any as typeof DEFAULT_CONFIG[K];
}

export async function getAllPlatformConfig() {
  const configs = await loadConfig();
  const result: Record<string, number | string> = {};
  for (const [key, defaultVal] of Object.entries(DEFAULT_CONFIG)) {
    if (typeof defaultVal === 'number') {
      result[key] = Number(configs[key] ?? defaultVal);
    } else {
      result[key] = configs[key] ?? defaultVal;
    }
  }
  return result;
}

export async function setPlatformConfig(key: string, value: string) {
  // FIX-24: Guard para límite inferior de comisión (0.5%)
  if (key === 'COMMISSION_RATE') {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0.005) {
      throw new Error("La comisión mínima de la plataforma no puede ser inferior a 0.5% (0.005)");
    }
  }

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  configCache = null; // invalidar cache
}

