'use server';

import { prisma } from '@/lib/dal/catalog';
import { calcDistanceKm } from '@/lib/geo';
import { Role } from '@prisma/client';
import { requireAuth } from '@/lib/auth-helpers';
import { z } from 'zod';

const CoordSchema = z.number().min(-90).max(90);
const RadiusSchema = z.number().min(0).max(5000);

/**
 * Calcula cúntos minoristas activos hay dentro de un radio determinado
 * desde las coordenadas de un mayorista, respetando los l�mites de admin.
 */
export async function getRetailersCountInRadius(lat: number, lng: number, radiusKm: number, wholesalerId?: string) {
  try {
    const validLat = CoordSchema.parse(lat);
    const validLng = CoordSchema.parse(lng);
    const validRadius = RadiusSchema.parse(radiusKm);

    let effectiveMaxRadius = 400; // Nuevo m�ximo global

    // Si tenemos el ID del mayorista, buscamos restricciones en su zona
    if (wholesalerId) {
      const user = await prisma.userProfile.findUnique({
        where: { id: wholesalerId },
        include: { 
          province: true,
          cityRelation: true
        }
      });

      if (user) {
        // La restriccín de ciudad anula la de provincia
        const cityLimit = user.cityRelation?.maxRadiusKm;
        const provinceLimit = user.province?.maxRadiusKm;
        
        if (cityLimit) effectiveMaxRadius = cityLimit;
        else if (provinceLimit) effectiveMaxRadius = provinceLimit;
      }
    }

    // Aplicar tope (el menor entre lo pedido y lo permitido)
    const finalRadius = Math.min(validRadius, effectiveMaxRadius);

    const retailers = await prisma.userProfile.findMany({
      take: 25,
      where: {
        role: Role.MINORISTA,
        isActive: true,
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        latitude: true,
        longitude: true,
      }
    });

    const inRange = retailers.filter(r => {
      if (r.latitude === null || r.longitude === null) return false;
      const dist = calcDistanceKm(validLat, validLng, r.latitude, r.longitude);
      return dist <= finalRadius;
    });

    return { 
      count: inRange.length, 
      finalRadius, 
      isRestricted: finalRadius < validRadius 
    };
  } catch {
    return { count: 0, finalRadius: radiusKm, isRestricted: false };
  }
}

/**
 * Crea una ciudad din�micamente si no existe en la base de datos oficial.
 * FIX-12: Requiere autenticacín para evitar creacín an�nima de ciudades.
 */
export async function createDynamicCity(name: string, provinceId: string) {
  await requireAuth(); // FIX-12: Requiere sesín activa
  try {
    const validName = z.string().min(2).max(100).parse(name);
    const validProvinceId = z.string().min(1).parse(provinceId);

    const existing = await prisma.city.findFirst({
      where: {
        name: { equals: validName, mode: 'insensitive' },
        provinceId: validProvinceId
      }
    });

    if (existing) return existing;

    return await prisma.city.create({
      data: {
        name: validName,
        provinceId: validProvinceId
      }
    });
  } catch {
    throw new Error('No se pudo crear la ciudad');
  }
}

/**
 * Retorna las provincias con sus ciudades para los selectores.
 */
export async function getProvinces() {
  return await prisma.province.findMany({
      take: 25,
    orderBy: { name: 'asc' },
    include: {
      cities: {
        orderBy: { name: 'asc' }
      }
    }
  });
}

