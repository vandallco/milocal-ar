'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { logger } from "@/lib/logger";

/**
 * Obtiene métricas detalladas del mercado para el dashboard administrativo.
 */
export async function getFullMarketAnalytics() {
  await requireRole(['ADMIN']);

  try {
    // 1. Usuarios por Provincia y Rol
    const userStats = await prisma.userProfile.groupBy({
      by: ['provinceId', 'role'],
      _count: { _all: true },
    });

    // 2. Ventas Totales por Provincia
    const orders = await prisma.order.findMany({
      select: {
        totalAmount: true,
        retailer: {
          select: { province: true }
        }
      }
    });

    const salesByProvince: Record<string, number> = {};
    orders.forEach(o => {
      const pName = o.retailer.province?.name || 'Desconocido';
      salesByProvince[pName] = (salesByProvince[pName] || 0) + Number(o.totalAmount);
    });

    // 3. Top Categorías
    const analyticsEvents = await prisma.analyticsEvent.findMany({
      where: { entityType: 'PRODUCT' },
      select: { entityId: true }
    });

    const categoryCounts: Record<string, number> = {};
    analyticsEvents.forEach(e => {
      if (e.entityId) categoryCounts[e.entityId] = (categoryCounts[e.entityId] || 0) + 1;
    });

    const categoryStats = Object.entries(categoryCounts)
      .map(([entityId, count]) => ({ entityId, _count: { _all: count } }))
      .sort((a, b) => b._count._all - a._count._all)
      .slice(0, 5);

    return {
      userStats,
      salesByProvince,
      categoryStats,
      totalRevenue: orders.reduce((acc, curr) => acc + Number(curr.totalAmount), 0),
      totalUsers: await prisma.userProfile.count(),
    };
  } catch (error: any) {
    logger.error("Error en getFullMarketAnalytics", { error: error.message });
    throw new Error('Error al cargar analíticas');
  }
}

/**
 * Recupera los últimos errores del sistema
 */
export async function getSystemErrorLogs(limit = 20) {
  await requireRole(['ADMIN']);

  try {
    return await prisma.systemError.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' }
    });
  } catch (error: any) {
    logger.error("Error en getSystemErrorLogs", { error: error.message });
    return [];
  }
}

