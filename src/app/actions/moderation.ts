'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth, requireRole } from "@/lib/auth-helpers";
import { revalidatePath } from "next/cache";

/**
 * P27: Sistema de Detección de Anomalías
 * Identifica comportamientos sospechosos basándose en auditoría y logs.
 */
export async function detectAnomalies(userId: string) {
  try {
    const session = await requireAuth();
    // Solo el propio usuario o un admin puede ver anomalías
    if (session.user.id !== userId && session.user.role !== 'ADMIN') {
      throw new Error("Recurso no encontrado o no autorizado");
    }

    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    // 1. Detección de ráfaga de pedidos (Spam de órdenes)
    const recentOrders = await prisma.order.count({
      where: {
        retailerId: userId,
        createdAt: { gt: twentyFourHoursAgo }
      }
    });

    if (recentOrders > 20) {
      await logAnomaly(userId, 'BURST_ORDERING', `El usuario realizó ${recentOrders} pedidos en 24hs.`);
      return { suspicious: true, reason: 'Spam de Pedidos' };
    }

    // 2. Localización inconsistente
    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { provinceId: true, cityId: true }
    });

    // Podríamos cruzar con IP en el futuro si tuviéramos acceso a logs de red integrados

    return { suspicious: false };
  } catch (error: any) {
    return { error: true };
  }
}

async function logAnomaly(userId: string, type: string, description: string) {
  // En este MVP usamos el sistema de actividad para alertar al admin
  await prisma.activityLog.create({
    data: {
      action: 'SECURITY_ALERT',
      userId,
      userRole: 'ADMIN', // Rol por defecto para alertas de sistema
      entity: 'UserProfile',
      entityId: userId,
      details: JSON.stringify({ type, description, timestamp: new Date() })
    }
  });
}

/**
 * P27: Moderación - Suspender/Activar Usuario
 */
export async function toggleUserStatus(userId: string, active: boolean) {
  await requireRole(['ADMIN']);

  await prisma.userProfile.update({
    where: { id: userId },
    data: { isActive: active }
  });

  revalidatePath('/admin');
  return { success: true };
}

/**
 * P27: Obtener Alertas de Seguridad para Admin
 */
export async function getSecurityAlerts(cursor?: string, take: number = 20) {
  await requireRole(['ADMIN']);

  const where = { action: 'SECURITY_ALERT' };

  const alerts = await prisma.activityLog.findMany({
    where,
    orderBy: { id: 'desc' },
    take: take + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    include: { user: { select: { storeName: true, role: true } } }
  });

  const hasMore = alerts.length > take;
  const data = hasMore ? alerts.slice(0, take) : alerts;
  const nextCursor = hasMore ? data[data.length - 1].id : null;

  return { data, nextCursor, hasMore };
}

