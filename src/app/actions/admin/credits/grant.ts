// src/app/actions/admin/credits/grant.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { grantCredits } from '@/lib/credits';

export async function grantCreditsAdmin(data: {
  wholesalerId: string;
  amount: number;
  reason: string;
}) {
  try {
    const session = await requireRole('ADMIN');
    const adminId = session.user.id;

    if (!data.wholesalerId || !data.amount || !data.reason) {
      return { success: false, error: 'Todos los campos son obligatorios.' };
    }

    if (data.amount <= 0) {
      return { success: false, error: 'El monto a otorgar debe ser mayor que 0.' };
    }

    const result = await grantCredits(
      data.wholesalerId,
      data.amount,
      'admin_grant',
      data.reason,
      adminId
    );

    return { success: true, newBalance: result.newBalance };
  } catch (error: any) {
    console.error('Error al otorgar créditos desde admin:', error);
    return { success: false, error: error.message || 'Error al otorgar créditos.' };
  }
}



