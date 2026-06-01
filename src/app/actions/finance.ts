'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from '@/lib/auth-helpers';

/**
 * FIX-32: Obtiene estadísticas financieras detalladas para el panel de administración.
 */
export async function getFinanceStats() {
  await requireRole(['ADMIN']);

  try {
    // 1. GMV Total y Comisiones Totales
    const stats = await prisma.order.aggregate({
      _sum: {
        totalAmount: true,
        platformCpaFee: true
      },
      where: {
        status: 'COMPLETADO',
        isSubOrder: true // Evitamos duplicados de la orden padre
      }
    });

    // 2. Liquidación de Comisiones
    const pendingSettlement = await prisma.order.aggregate({
      _sum: { platformCpaFee: true },
      where: {
        status: 'COMPLETADO',
        isSubOrder: true,
        platformFeeTransferred: false
      }
    });

    const settledCommissions = await prisma.order.aggregate({
      _sum: { platformCpaFee: true },
      where: {
        status: 'COMPLETADO',
        isSubOrder: true,
        platformFeeTransferred: true
      }
    });

    // 3. Ingresos por Mes (�sltimos 6 meses)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRevenue = await prisma.$queryRaw`
      SELECT 
        TO_CHAR(date_trunc('month', "createdAt"), 'YYYY-MM') as month,
        SUM("totalAmount") as gmv,
        SUM("platformCpaFee") as revenue
      FROM "Order"
      WHERE "status" = 'COMPLETADO' AND "isSubOrder" = true AND "createdAt" >= ${sixMonthsAgo}
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    // 4. �sltimas �"rdenes para liquidar
    const pendingOrders = await prisma.order.findMany({
      where: {
        status: 'COMPLETADO',
        isSubOrder: true,
        platformFeeTransferred: false
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        wholesaler: { select: { storeName: true } },
        retailer: { select: { storeName: true } }
      }
    });

    return {
      success: true,
      data: {
        totalGMV: Number(stats._sum.totalAmount || 0),
        totalRevenue: Number(stats._sum.platformCpaFee || 0),
        pendingSettlement: Number(pendingSettlement._sum.platformCpaFee || 0),
        settledCommissions: Number(settledCommissions._sum.platformCpaFee || 0),
        monthlyRevenue: JSON.parse(JSON.stringify(monthlyRevenue)),
        pendingOrders: JSON.parse(JSON.stringify(pendingOrders))
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { generatePlatformCommissionInvoice } from './platform-invoice';

/**
 * FIX-31: Marca órdenes como liquidadas.
 */
export async function settleCommissions(orderIds: string[]) {
  await requireRole(['ADMIN']);

  try {
    await prisma.order.updateMany({
      where: { id: { in: orderIds } },
      data: { platformFeeTransferred: true }
    });

    // Generar facturas para cada orden liquidada (FIX-34b)
    for (const id of orderIds) {
      await generatePlatformCommissionInvoice(id).catch(e => console.error("Error generating invoice for order", id, e));
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

