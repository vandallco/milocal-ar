'use server';

import { prisma } from "@/lib/dal/catalog";
import { apiRateLimit } from "@/lib/ratelimit";
import { headers } from "next/headers";

import { requireAuth } from '@/lib/auth-helpers';

async function applyRateLimit() {
  const reqHeaders = await headers();
  const ip = reqHeaders.get("x-forwarded-for")?.split(',')[0] || "127.0.0.1";
  const { success } = await apiRateLimit.limit(ip);
  if (!success) throw new Error("Demasiadas consultas.");
}

export async function getProvinces() {
  await applyRateLimit();
  return await prisma.province.findMany({
      take: 25,
    orderBy: { name: "asc" },
  });
}

export async function getCities(provinceId: string) {
  await applyRateLimit();
  return await prisma.city.findMany({
      take: 25,
    where: { provinceId },
    orderBy: { name: "asc" },
  });
}

/**
 * Motor de Cálculo de Audiencia Geoespacial
 * Calcula cuántos usuarios (de ciertos roles) están dentro de una zona.
 */
export async function countAudienceInZone(params: {
  lat?: number;
  lng?: number;
  radius?: number;       // en km
  provinceIds?: string[];
  cityIds?: string[];
  roles: string[];
}) {
  await requireAuth();
  await applyRateLimit();
  const { lat, lng, radius, provinceIds, cityIds, roles } = params;

  // 1. Caso Regiones (Provincias/Ciudades) - Fábricas
  if (provinceIds?.length || cityIds?.length) {
    const count = await prisma.userProfile.count({
      where: {
        role: { in: roles as any },
        isActive: true,
        OR: [
          { provinceId: { in: provinceIds || [] } },
          { cityId: { in: cityIds || [] } }
        ]
      }
    });
    return count;
  }

  // 2. Caso Radio (Haversine) - Mayoristas
  if (lat && lng && radius) {
    // Nota: Para performance en producción extrema, esto se haría con PostGIS (ST_Distance).
    // Aquí implementamos una aproximación eficiente en JS sobre el subset de la DB.
    const candidates = await prisma.userProfile.findMany({
      take: 25,
      where: {
        role: { in: roles as any },
        isActive: true,
        latitude: { not: null },
        longitude: { not: null }
      },
      select: { latitude: true, longitude: true }
    });

    const count = candidates.filter(c => {
      const dist = calculateDistance(lat, lng, c.latitude!, c.longitude!);
      return dist <= radius;
    }).length;

    return count;
  }

  return 0;
}

// Helper: Haversine Formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

