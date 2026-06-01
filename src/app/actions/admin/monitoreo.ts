// src/app/actions/admin/monitoreo.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { getWhatsAppRoutingStats } from '@/lib/whatsapp-routing';

export async function getMonitoreoStats() {
  // Asegurar que el usuario sea administrador
  await requireRole('ADMIN');

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    pendingQueue,
    sendingQueue,
    sentTodayQueue,
    failedTodayQueue,
    totalQueue,
    recentQueue,
    systemErrorCount,
    recentErrors,
    totalUsers,
    totalOffers,
    totalOrders
  ] = await Promise.all([
    // Métricas de Cola de WhatsApp
    prisma.whatsAppMessageQueue.count({ where: { status: 'pending' } }),
    prisma.whatsAppMessageQueue.count({ where: { status: 'sending' } }),
    prisma.whatsAppMessageQueue.count({
      where: {
        status: 'sent',
        lastAttempt: { gte: startOfToday }
      }
    }),
    prisma.whatsAppMessageQueue.count({
      where: {
        status: 'failed',
        lastAttempt: { gte: startOfToday }
      }
    }),
    prisma.whatsAppMessageQueue.count(),
    prisma.whatsAppMessageQueue.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        to: true,
        type: true,
        status: true,
        attempts: true,
        lastAttempt: true,
        error: true,
        createdAt: true
      }
    }),
    // Errores de Sistema
    prisma.systemError.count(),
    prisma.systemError.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' }
    }),
    // Estadísticas del Marketplace
    prisma.userProfile.count(),
    prisma.offer.count({ where: { isActive: true } }),
    prisma.order.count()
  ]);

  // Routing de WhatsApp
  const routing = getWhatsAppRoutingStats();

  return {
    queue: {
      pending: pendingQueue,
      sending: sendingQueue,
      sentToday: sentTodayQueue,
      failedToday: failedTodayQueue,
      total: totalQueue,
      recent: JSON.parse(JSON.stringify(recentQueue))
    },
    errors: {
      total: systemErrorCount,
      recent: JSON.parse(JSON.stringify(recentErrors))
    },
    marketplace: {
      users: totalUsers,
      activeOffers: totalOffers,
      orders: totalOrders
    },
    routing,
    timestamp: new Date().toISOString()
  };
}

