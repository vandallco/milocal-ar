// src/app/actions/admin/credits/grant-bulk.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { grantCredits } from '@/lib/credits';

/**
 * Otorga créditos a TODOS los usuarios de un rol determinado (o a todos los roles).
 * Uso exclusivo de administradores.
 */
export async function grantCreditsByRole(data: {
  role: 'MAYORISTA' | 'MINORISTA' | 'FABRICA' | 'TODOS';
  amount: number;
  reason: string;
}) {
  try {
    const session = await requireRole('ADMIN');
    const adminId = session.user.id;

    if (!data.amount || !data.reason) {
      return { success: false, error: 'El monto y el motivo son obligatorios.' };
    }
    if (data.amount <= 0) {
      return { success: false, error: 'El monto debe ser mayor que 0.' };
    }

    // Obtener usuarios del rol (o todos si es TODOS)
    const whereClause = data.role === 'TODOS' ? {} : { role: data.role as any };
    const users = await prisma.userProfile.findMany({
      where: { ...whereClause, isActive: true, isBanned: false },
      select: { id: true },
    });

    if (users.length === 0) {
      return { success: false, error: 'No se encontraron usuarios activos con ese rol.' };
    }

    // Acreditar a cada usuario
    let successCount = 0;
    const errors: string[] = [];

    for (const user of users) {
      try {
        await grantCredits(user.id, data.amount, 'admin_grant', data.reason, adminId);
        successCount++;
      } catch (err: any) {
        errors.push(`${user.id}: ${err.message}`);
      }
    }

    return {
      success: true,
      successCount,
      totalUsers: users.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error: any) {
    console.error('Error al otorgar créditos por rol:', error);
    return { success: false, error: error.message || 'Error al otorgar créditos por rol.' };
  }
}

/**
 * Otorga créditos a TODOS los usuarios de una provincia determinada.
 * Uso exclusivo de administradores.
 */
export async function grantCreditsByProvince(data: {
  provinceId: string;
  amount: number;
  reason: string;
}) {
  try {
    const session = await requireRole('ADMIN');
    const adminId = session.user.id;

    if (!data.provinceId || !data.amount || !data.reason) {
      return { success: false, error: 'La provincia, el monto y el motivo son obligatorios.' };
    }
    if (data.amount <= 0) {
      return { success: false, error: 'El monto debe ser mayor que 0.' };
    }

    // Obtener usuarios de la provincia
    const users = await prisma.userProfile.findMany({
      where: { provinceId: data.provinceId, isActive: true, isBanned: false },
      select: { id: true },
    });

    if (users.length === 0) {
      return { success: false, error: 'No se encontraron usuarios activos en esa provincia.' };
    }

    // Acreditar a cada usuario
    let successCount = 0;
    const errors: string[] = [];

    for (const user of users) {
      try {
        await grantCredits(user.id, data.amount, 'admin_grant', data.reason, adminId);
        successCount++;
      } catch (err: any) {
        errors.push(`${user.id}: ${err.message}`);
      }
    }

    return {
      success: true,
      successCount,
      totalUsers: users.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error: any) {
    console.error('Error al otorgar créditos por provincia:', error);
    return { success: false, error: error.message || 'Error al otorgar créditos por provincia.' };
  }
}

