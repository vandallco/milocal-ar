'use server';

import { prisma } from "@/lib/dal/catalog";
import { apiRateLimit } from "@/lib/ratelimit";
import { headers } from "next/headers";

async function applyRateLimit() {
  const reqHeaders = await headers();
  const ip = reqHeaders.get("x-forwarded-for")?.split(',')[0] || "127.0.0.1";
  const { success } = await apiRateLimit.limit(ip);
  if (!success) throw new Error("Demasiadas consultas.");
}

/**
 * Acción pública para obtener configuraciones del sistema no sensibles.
 * No requiere rol de ADMIN.
 */
export async function getPublicSystemConfig() {
  await applyRateLimit();
  try {
    const configs = await prisma.systemConfig.findMany({
      take: 25,
      where: {
        key: {
          in: ['VOICE_MODULE_ENABLED', 'MAINTENANCE_MODE']
        }
      }
    });
    
    const configMap = configs.reduce((acc: any, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    
    return { success: true, data: configMap };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

