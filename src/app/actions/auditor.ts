"use server";

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from "@/lib/auth-helpers";

/**
 * Estadísticas para el Administrador (Auditoría de Sistema)
 */
export async function getSystemAnalytics() {
  await requireRole("ADMIN");

  const [totalOffers, totalViews, totalInquiries, totalSales, errors] = await Promise.all([
    prisma.inventory.count(),
    prisma.analyticsEvent.count({ where: { eventType: 'VIEW' } }),
    prisma.analyticsEvent.count({ where: { eventType: 'INQUIRY' } }),
    prisma.order.count(),
    prisma.systemError.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    })
  ]);

  // ño. FIX: No exponer stack traces �?" solo message y path
  const safeErrors = errors.map(e => ({
    id: e.id,
    message: e.message,
    path: e.path,
    createdAt: e.createdAt,
  }));

  const viewsByProvince = await prisma.analyticsEvent.groupBy({
    by: ['provinceId'],
    where: { eventType: 'VIEW', provinceId: { not: null } },
    _count: { _all: true }
  });

  const provinces = await prisma.province.findMany({
    where: { id: { in: viewsByProvince.map(p => p.provinceId!) } }
  });

  const geoStats = viewsByProvince.map(vp => ({
    name: provinces.find(p => p.id === vp.provinceId)?.name || 'Desconocido',
    count: vp._count._all
  }));

  return {
    totalOffers,
    totalViews,
    totalInquiries,
    totalSales,
    errors: safeErrors,
    geoStats
  };
}

