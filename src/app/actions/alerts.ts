// src/app/actions/alerts.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { createNotification } from './notifications';
import { requireAuth } from '@/lib/auth-helpers';

/**
 * Escanea el inventario en busca de productos que necesiten reposición (reorderPoint)
 */
export async function checkReorderAlerts(userId: string) {
  const session = await requireAuth();
  if (session.user.id !== userId && session.user.role !== 'ADMIN') {
    throw new Error('No autorizado para ver estas alertas.');
  }

  try {
    const lowStockItems = await prisma.inventory.findMany({
      where: {
        wholesalerId: userId,
        stockQty: { lte: prisma.inventory.fields.reorderPoint }
      },
      include: {
        product: true
      }
    });

    for (const item of lowStockItems) {
      await createNotification({
        userId,
        type: 'SYSTEM',
        title: '�Y"" Alerta de Reposición',
        message: `El producto ${item.product.name} ha alcanzado el punto de reposición (${item.stockQty} unidades restantes).`,
        actionUrl: '/mayorista/inventario'
      });
    }

    return { success: true, count: lowStockItems.length };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

