// src/app/actions/admin/credits/update-prices.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';

export async function updateCreditPackage(data: {
  packageId?: number; // si se edita, o undefined si se crea
  name: string;
  credits: number;
  priceARS: number;
  bonusCredits?: number;
  active?: boolean;
  sortOrder?: number;
}) {
  try {
    await requireRole('ADMIN');

    if (!data.name || !data.credits || !data.priceARS) {
      return { success: false, error: 'Campos obligatorios incompletos.' };
    }

    if (data.packageId) {
      // Editar
      const updated = await prisma.creditPackage.update({
        where: { id: data.packageId },
        data: {
          name: data.name,
          credits: data.credits,
          priceARS: data.priceARS,
          bonusCredits: data.bonusCredits || null,
          active: data.active !== undefined ? data.active : true,
          sortOrder: data.sortOrder || 0,
        },
      });
      return { success: true, package: updated };
    } else {
      // Crear nuevo
      const created = await prisma.creditPackage.create({
        data: {
          name: data.name,
          credits: data.credits,
          priceARS: data.priceARS,
          bonusCredits: data.bonusCredits || null,
          active: data.active !== undefined ? data.active : true,
          sortOrder: data.sortOrder || 0,
        },
      });
      return { success: true, package: created };
    }
  } catch (error: any) {
    console.error('Error al guardar paquete de créditos:', error);
    return { success: false, error: error.message || 'Error al guardar el paquete.' };
  }
}

