'use server';

import { prisma } from '@/lib/dal/catalog';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth-helpers';
import { z } from "zod";

const IdSchema = z.string().min(1);

/**
 * Establece el límite de radio máximo para una provincia o ciudad.
 */
export async function setGeoLimit(type: 'PROVINCE' | 'CITY', id: string, limit: number | null) {
  await requireRole(['ADMIN']);

  try {
    const validId = IdSchema.parse(id);
    const validLimit = limit !== null ? z.number().min(0).max(10000).parse(limit) : null;
    
    if (type === 'PROVINCE') {
      await prisma.province.update({
        where: { id: validId },
        data: { maxRadiusKm: validLimit }
      });
    } else {
      await prisma.city.update({
        where: { id: validId },
        data: { maxRadiusKm: validLimit }
      });
    }
    
    revalidatePath('/admin/geografia');
    revalidatePath('/mayorista/catalogo');
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar el límite' };
  }
}

/**
 * Obtiene la estructura geográfica completa con sus límites actuales.
 */
export async function getGeoStructure() {
  await requireRole(['ADMIN']);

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

/**
 * P1: Activa o desactiva una Provincia.
 */
export async function toggleProvinceStatus(provinceId: string, active: boolean) {
  await requireRole(['ADMIN']);

  try {
    const validId = IdSchema.parse(provinceId);
    const validActive = z.boolean().parse(active);

    await prisma.province.update({
      where: { id: validId },
      data: { active: validActive }
    });
    
    revalidatePath('/admin');
    revalidatePath('/admin/geografia');
    revalidatePath('/register');
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar el estado de la provincia' };
  }
}

/**
 * P1.1: Activa o desactiva una Ciudad.
 */
export async function toggleCityStatus(cityId: string, active: boolean) {
  await requireRole(['ADMIN']);

  try {
    const validId = IdSchema.parse(cityId);
    const validActive = z.boolean().parse(active);

    await prisma.city.update({
      where: { id: validId },
      data: { active: validActive }
    });
    
    revalidatePath('/admin');
    revalidatePath('/admin/geografia');
    revalidatePath('/register');
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar el estado de la ciudad' };
  }
}

/**
 * P1.2: Actualiza el cartel de anuncio para una ubicación.
 */
export async function updateGeoAnnouncement(type: 'PROVINCE' | 'CITY', id: string, message: string | null) {
  await requireRole(['ADMIN']);

  try {
    const validId = IdSchema.parse(id);
    const validMessage = message ? z.string().max(500).parse(message) : null;
    
    if (type === 'PROVINCE') {
      await prisma.province.update({
        where: { id: validId },
        data: { announcement: validMessage }
      });
    } else {
      await prisma.city.update({
        where: { id: validId },
        data: { announcement: validMessage }
      });
    }
    
    revalidatePath('/admin');
    revalidatePath('/admin/geografia');
    revalidatePath('/register');
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar el anuncio' };
  }
}

