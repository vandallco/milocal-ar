'use server';

import { logger } from '@/lib/logger';

import { prisma } from '@/lib/dal/catalog';
import { calcDistanceKm } from '@/lib/geo';
import { Role } from '@prisma/client';
import { requireAuth } from '@/lib/auth-helpers';

/**
 * Server Action para calcular el alcance estimado de una oferta.
 * v8.0 - Soporta Mayoristas (radio/provincia) y Fábricas (provincias/ciudades).
 */
export async function getReachEstimate(params: {
  role: 'MAYORISTA' | 'FABRICA';
  reachType: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  provinceId?: string;
  selectedProvinces?: string[];
  selectedCities?: string[];
}) {
  const session = await requireAuth();
  try {
    const { reachType, lat, lng, radiusKm, provinceId, selectedProvinces, selectedCities } = params;
    const role = session.user.role;

    if (role === 'MAYORISTA') {
      // Los mayoristas alcanzan MINORISTAS
      if (reachType === 'RADIUS' && lat && lng && radiusKm) {
        const retailers = await prisma.userProfile.findMany({
          where: { role: Role.MINORISTA, isActive: true, latitude: { not: null }, longitude: { not: null } },
          select: { latitude: true, longitude: true }
        });
        const count = retailers.filter(r => calcDistanceKm(lat, lng, r.latitude!, r.longitude!) <= radiusKm).length;
        return { total: count };
      }
      
      if (reachType === 'PROVINCE' && provinceId) {
        const count = await prisma.userProfile.count({
          where: { role: Role.MINORISTA, isActive: true, provinceId }
        });
        return { total: count };
      }

      if (reachType === 'BOTH' && lat && lng && radiusKm && provinceId) {
        const retailers = await prisma.userProfile.findMany({
          where: { 
            role: Role.MINORISTA, 
            isActive: true, 
            OR: [
              { provinceId },
              { AND: [{ latitude: { not: null } }, { longitude: { not: null } }] }
            ]
          },
          select: { latitude: true, longitude: true, provinceId: true }
        });
        const count = retailers.filter(r => 
          r.provinceId === provinceId || 
          (r.latitude && r.longitude && calcDistanceKm(lat, lng, r.latitude, r.longitude) <= radiusKm)
        ).length;
        return { total: count };
      }
    }

    if (role === 'FABRICA') {
      // Las fábricas alcanzan MAYORISTAS
      if (reachType === 'ALL') {
        const count = await prisma.userProfile.count({
          where: { role: Role.MAYORISTA, isActive: true }
        });
        return { total: count };
      }

      if (reachType === 'SELECTED_PROVINCES' && selectedProvinces && selectedProvinces.length > 0) {
        const count = await prisma.userProfile.count({
          where: { role: Role.MAYORISTA, isActive: true, provinceId: { in: selectedProvinces } }
        });
        return { total: count };
      }

      if (reachType === 'SELECTED_CITIES' && selectedCities && selectedCities.length > 0) {
        const count = await prisma.userProfile.count({
          where: { role: Role.MAYORISTA, isActive: true, cityId: { in: selectedCities } }
        });
        return { total: count };
      }
    }

    return { total: 0 };
  } catch (error) {
    logger.error('[ReachEstimate] Error:', error);
    return { total: 0, error: 'Error al calcular alcance' };
  }
}

