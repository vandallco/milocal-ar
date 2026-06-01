import { NextResponse } from 'next/server';
import { randomUUID, timingSafeEqual } from 'crypto';
import { prisma } from "@/lib/dal/catalog";
import { autoResolveStaleDisputes } from "@/app/actions/disputes";
import { cleanupOldLogsInternal } from '@/app/actions/admin-action';
import { vendorConfirmDeliveryInternal } from '@/app/actions/escrow';
import { executeRecurringOrdersInternal } from '@/app/actions/recurring-orders';
import { logger } from "@/lib/logger";
import { getSecret } from '@/lib/secrets';
import { safeCompare } from '@/lib/security';

export const dynamic = 'force-dynamic';

/**
 * CRON MAESTRO: Consolidación de todas las tareas de mantenimiento para el Plan Hobby de Vercel.
 * Vercel Hobby permite un solo Cron Job. Este endpoint ejecuta todas las tareas secuencialmente.
 * Frecuencia recomendada: Una vez al día (0 0 * * *)
 */

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = getSecret('cronSecret');
  const requestId = request.headers.get('x-request-id') || randomUUID();
  const logCtx = { requestId, job: 'master-cron' };

  if (!cronSecret || !authHeader || !safeCompare(authHeader, `Bearer ${cronSecret}`)) {
    logger.warn('Intento de ejecución de CRON no autorizado o CRON_SECRET no configurado', logCtx);
    return new Response('Unauthorized', { status: 401 });
  }

  const results: Record<string, any> = {
    timestamp: new Date().toISOString(),
    tasks: {}
  };

  try {
    logger.info("�Y�- Iniciando Master Cron Job...", logCtx);

    // 1. RESOLVER TRANSACCIONES Y DISPUTAS
    try {
      logger.info("  - Ejecutando: resolve-transactions", logCtx);
      await autoResolveStaleDisputes();

      const now = new Date();
      const autoAcceptable = await prisma.transaction.findMany({
        take: 100, // FIX-08: Pagination
        where: {
          status: 'COMPLETADO' as any,
          confirmedByBuyer: true,
          autoAcceptDeadline: { lt: now },
          problemReported: false
        }
      });

      let confirmed = 0;
      let confirmErrors = 0;
      for (const tx of autoAcceptable) {
        const res = await vendorConfirmDeliveryInternal(tx.id);
        if (res.success) confirmed++;
        else confirmErrors++;
      }

      await prisma.transaction.updateMany({
        where: {
          status: 'EN_LOCAL',
          qrExpiresAt: { lt: now }
        },
        data: {
          status: 'EN_CAMINO',
          qrCode: null,
          qrExpiresAt: null
        }
      });
      results.tasks.resolveTransactions = {
        success: true,
        processed: autoAcceptable.length,
        confirmed,
        confirmErrors
      };
    } catch (e: any) {
      logger.error("  ÑO Error en resolve-transactions", { ...logCtx, error: e.message, stack: e.stack });
      results.tasks.resolveTransactions = { success: false, error: 'Error interno' };
    }

    // 2. TIMEOUT ORDERS & AUTO-CANCEL RESERVATIONS (Pedidos sin respuesta por 24hs y reservas inactivas por 72hs)
    try {
      logger.info("  - Ejecutando: timeout-orders", logCtx);
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const threeDaysAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);

      // A. Pedidos PENDING viejos (24 horas)
      const expiredOrders = await prisma.order.findMany({
        take: 50,
        where: {
          status: 'PENDING',
          createdAt: { lt: oneDayAgo }
        },
        include: { 
          retailer: { select: { storeName: true } },
          items: true
        }
      });

      for (const order of expiredOrders) {
        await prisma.$transaction(async (tx) => {
          // Devolver stock
          for (const item of order.items) {
            if (order.offerId) {
              const offer = await tx.offer.findUnique({ where: { id: order.offerId } });
              if (offer) {
                await tx.offer.update({
                  where: { id: order.offerId },
                  data: { stockQty: { increment: item.quantity } }
                });
              }
            }
          }

          await tx.order.update({
            where: { id: order.id },
            data: { status: 'CANCELLED' }
          });

          await tx.notification.create({
            data: {
              userId: order.wholesalerId!,
              type: 'SYSTEM_ALERT' as any,
              title: 'Pedido Expirado',
              message: `El pedido de ${order.retailer.storeName} expiró por falta de respuesta y el stock fue liberado.`,
              actionUrl: `/mayorista/pedidos`,
              priority: 'MEDIUM'
            }
          });
        });
      }

      // B. Reservas pending_mayorista o confirmed inactivas (72 horas)
      const staleReservations = await prisma.order.findMany({
        take: 50,
        where: {
          status: { in: ['pending_mayorista', 'confirmed'] },
          createdAt: { lt: threeDaysAgo }
        },
        include: { 
          retailer: { select: { storeName: true } },
          items: true
        }
      });

      for (const resv of staleReservations) {
        await prisma.$transaction(async (tx) => {
          // Devolver stock
          for (const item of resv.items) {
            if (resv.offerId) {
              const offer = await tx.offer.findUnique({ where: { id: resv.offerId } });
              if (offer) {
                await tx.offer.update({
                  where: { id: resv.offerId },
                  data: { stockQty: { increment: item.quantity } }
                });
              }
            }
          }

          await tx.order.update({
            where: { id: resv.id },
            data: { 
              status: 'rejected',
              notes: resv.notes ? `${resv.notes}\n[SISTEMA]: Cancelado automáticamente por inactividad de 72 horas.` : `[SISTEMA]: Cancelado automáticamente por inactividad de 72 horas.`
            }
          });

          // Notificar al minorista
          await tx.notification.create({
            data: {
              userId: resv.retailerId,
              type: 'ORDER_CANCELLED' as any,
              title: 'Reserva Expirada',
              message: `Tu reserva con el mayorista expiró por inactividad (72 horas) y el stock fue liberado.`,
              actionUrl: `/minorista/reservas`,
              priority: 'HIGH'
            }
          });

          // Notificar al mayorista
          if (resv.wholesalerId) {
            await tx.notification.create({
              data: {
                userId: resv.wholesalerId,
                type: 'ORDER_CANCELLED' as any,
                title: 'Reserva Expirada',
                message: `La reserva de "${resv.retailer.storeName}" expiró automáticamente por inactividad.`,
                actionUrl: `/mayorista/pedidos`,
                priority: 'MEDIUM'
              }
            });
          }
        });
      }

      results.tasks.timeoutOrders = { 
        success: true, 
        processedExpired: expiredOrders.length,
        processedStale: staleReservations.length
      };
    } catch (e: any) {
      logger.error("  ÑO Error en timeout-orders", { ...logCtx, error: e.message });
      results.tasks.timeoutOrders = { success: false, error: 'Error interno' };
    }

    // 3. EXPIRE DEALS (Ofertas vencidas)
    try {
      logger.info("  - Ejecutando: expire-deals", logCtx);
      const now = new Date();
      const expireResult = await prisma.flashDeal.updateMany({
        where: { expiresAt: { lt: now }, isActive: true },
        data: { isActive: false }
      });
      results.tasks.expireDeals = { success: true, deactivated: expireResult.count };
    } catch (e: any) {
      logger.error("  ÑO Error en expire-deals", { ...logCtx, error: e.message });
      results.tasks.expireDeals = { success: false, error: 'Error interno' };
    }

    // 4. LOW STOCK ALERTS
    try {
      logger.info("  - Ejecutando: low-stock-alerts", logCtx);
      const lowStockItems = await prisma.inventory.findMany({
        take: 100, // FIX-08: Pagination
        where: { stockQty: { lte: 10, gt: 0 } },
        include: { product: { select: { name: true } } }
      });

      const itemsByWholesaler = lowStockItems.reduce((acc, item) => {
        const wid = item.wholesalerId;
        if (!acc[wid]) acc[wid] = [];
        acc[wid].push(item.product.name);
        return acc;
      }, {} as Record<string, string[]>);

      let notified = 0;
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      for (const [wholesalerId, products] of Object.entries(itemsByWholesaler)) {
        const prodList = products as string[];
        
        // FIX-13: Notification Dedup - Usar query optimizada (id instead of full object)
        const recentNote = await prisma.notification.findFirst({
          where: {
            userId: wholesalerId,
            title: '�s�️ Stock Bajo',
            createdAt: { gt: twentyFourHoursAgo }
          },
          select: { id: true }
        });

        if (!recentNote) {
          await prisma.notification.create({
            data: {
              userId: wholesalerId,
              type: 'SYSTEM',
              title: '�s�️ Stock Bajo',
              message: `Tenés stock bajo en: ${prodList.slice(0, 3).join(', ')}${prodList.length > 3 ? '...' : ''}`,
              actionUrl: '/mayorista/inventario',
              priority: 'MEDIUM',
            }
          });
          notified++;
        }
      }
      results.tasks.lowStockAlerts = { success: true, notified };
    } catch (e: any) {
      logger.error("  ÑO Error en low-stock-alerts", { ...logCtx, error: e.message });
      results.tasks.lowStockAlerts = { success: false, error: 'Error interno' };
    }

    // 5. CLEANUP LOGS
    try {
      logger.info("  - Ejecutando: cleanup-old-logs", logCtx);
      const res = await cleanupOldLogsInternal(90);
      results.tasks.cleanupLogs = { ...res };
    } catch (e: any) {
      logger.error("  ÑO Error en cleanup-old-logs", { ...logCtx, error: e.message });
      results.tasks.cleanupLogs = { success: false, error: 'Error interno' };
    }

    // 6. PRICE DECAY (Caducidad de Precios)
    try {
      logger.info("  - Ejecutando: price-decay", logCtx);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      // Paso 1: Marcar como stale los no actualizados en 7 días
      const staleRes = await prisma.masterProduct.updateMany({
        where: { isActive: true, updatedAt: { lt: sevenDaysAgo }, isPriceStale: false },
        data: { isPriceStale: true, priceStaleSince: new Date() }
      });

      // Paso 2: Desactivar los que llevan 14 días (o 7 días desde que son stale)
      const deactivatedRes = await prisma.masterProduct.updateMany({
        where: { isPriceStale: true, priceStaleSince: { lt: sevenDaysAgo } },
        data: { isActive: false }
      });

      results.tasks.priceDecay = { 
        success: true, 
        markedStale: staleRes.count, 
        deactivated: deactivatedRes.count 
      };
    } catch (e: any) {
      logger.error("  ÑO Error en price-decay", { ...logCtx, error: e.message });
      results.tasks.priceDecay = { success: false, error: 'Error interno' };
    }

    // 7. CLOSE EXPIRED CHATS
    try {
      logger.info("  - Ejecutando: close-expired-chats", logCtx);
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      const closedChats = await prisma.orderChat.updateMany({
        where: { status: 'OPEN', updatedAt: { lt: threeDaysAgo } },
        data: { status: 'CLOSED' }
      });
      results.tasks.closeExpiredChats = { success: true, count: closedChats.count };
    } catch (e: any) {
      logger.error("  ÑO Error en close-expired-chats", { ...logCtx, error: e.message });
      results.tasks.closeExpiredChats = { success: false, error: 'Error interno' };
    }

    // 8. EXPIRE POINTS
    try {
      logger.info("  - Ejecutando: expire-points", logCtx);
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      
      const expiredPoints = await prisma.pointsLedger.findMany({
        take: 100, // FIX-08: Pagination
        where: { createdAt: { lt: oneYearAgo }, status: 'ACTIVE' },
        select: { id: true, points: true, userId: true }
      });

      const userTotals: Record<string, { total: number, ids: string[] }> = {};
      for (const entry of expiredPoints) {
        if (!userTotals[entry.userId]) userTotals[entry.userId] = { total: 0, ids: [] };
        userTotals[entry.userId].total += entry.points;
        userTotals[entry.userId].ids.push(entry.id);
      }

      for (const [userId, data] of Object.entries(userTotals)) {
        await prisma.$transaction(async (tx) => {
          const user = await tx.userProfile.findUnique({ 
            where: { id: userId }, 
            select: { loyaltyPoints: true } 
          });
          if (!user) return;

          const pointsToSubtract = Math.min(user.loyaltyPoints, data.total);

          await tx.userProfile.update({
            where: { id: userId },
            data: { loyaltyPoints: { decrement: pointsToSubtract } }
          });

          await tx.pointsLedger.updateMany({
            where: { id: { in: data.ids } },
            data: { status: 'EXPIRED' }
          });
        });
      }
      results.tasks.expirePoints = { success: true, count: expiredPoints.length, usersAffected: Object.keys(userTotals).length };
    } catch (e: any) {
      logger.error("  ÑO Error en expire-points", { ...logCtx, error: e.message });
      results.tasks.expirePoints = { success: false, error: 'Error interno' };
    }

    // 9. REPUTATION SUSPENSION
    try {
      logger.info("  - Ejecutando: reputation-suspension", logCtx);
      const badReputationUsers = await prisma.userProfile.findMany({
        take: 100, // FIX-08: Pagination
        where: { reputationScore: { lt: 30 }, isActive: true, role: { in: ['MAYORISTA', 'FABRICA'] } }
      });

      for (const user of badReputationUsers) {
        await prisma.userProfile.update({
          where: { id: user.id },
          data: { isActive: false, verificationNotes: 'Suspendido automáticamente por baja reputación (< 30).' }
        });
      }
      results.tasks.reputationSuspension = { success: true, count: badReputationUsers.length };
    } catch (e: any) {
      logger.error("  ÑO Error en reputation-suspension", { ...logCtx, error: e.message });
      results.tasks.reputationSuspension = { success: false, error: 'Error interno' };
    }

    // 10. NIGHTLY AUDIT
    try {
      logger.info("  - Ejecutando: nightly-audit", logCtx);
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const dailyGMV = await prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { createdAt: { gte: today }, status: 'COMPLETADO' }
      });

      const admin = await prisma.userProfile.findFirst({ where: { role: 'ADMIN' } });
      
      await prisma.activityLog.create({
        data: {
          action: 'NIGHTLY_AUDIT',
          userId: admin?.id || 'system',
          userRole: 'ADMIN',
          entity: 'System',
          details: JSON.stringify({
            message: `Auditoría completada. GMV Diario: $${dailyGMV._sum.totalAmount || 0}`,
            gmv: dailyGMV._sum.totalAmount,
            timestamp: new Date()
          })
        }
      });
      results.tasks.nightlyAudit = { success: true, gmv: Number(dailyGMV._sum.totalAmount || 0) };
    } catch (e: any) {
      logger.error("  ÑO Error en nightly-audit", { ...logCtx, error: e.message });
      results.tasks.nightlyAudit = { success: false, error: 'Error interno' };
    }

    // 11. RATING PROMPT
    try {
      logger.info("  - Ejecutando: rating-prompt", logCtx);
      const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      const ordersToRate = await prisma.order.findMany({
        take: 100, // FIX-08: Pagination
        where: { status: 'COMPLETADO', updatedAt: { lt: twoDaysAgo }, reviews: { none: {} } },
        select: { id: true, retailerId: true }
      });

      for (const order of ordersToRate) {
        // FIX-20: Dedup notifications (Rating Prompt)
        const recentNote = await prisma.notification.findFirst({
          where: {
            userId: order.retailerId,
            title: '⭐ ¡Calificá tu compra!',
            actionUrl: `/minorista/pedidos/${order.id}`
          },
          select: { id: true }
        });

        if (!recentNote) {
          await prisma.notification.create({
            data: {
              userId: order.retailerId,
              type: 'SYSTEM',
              title: '⭐ ¡Calificá tu compra!',
              message: `Tu pedido #${order.id.substring(0, 8)} ya fue entregado. ¡Tu opinión nos ayuda!`,
              actionUrl: `/minorista/pedidos/${order.id}`,
              priority: 'LOW'
            }
          });
        }
      }
      results.tasks.ratingPrompt = { success: true, count: ordersToRate.length };
    } catch (e: any) {
      logger.error("  ÑO Error en rating-prompt", { ...logCtx, error: e.message });
      results.tasks.ratingPrompt = { success: false, error: 'Error interno' };
    }

    // 12. WEEKLY REPORT
    if (new Date().getDay() === 1) {
      try {
        logger.info("  - Ejecutando: weekly-report", logCtx);
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        const [weeklyOrders, weeklyGMV, newUsers] = await Promise.all([
          prisma.order.count({ where: { createdAt: { gte: oneWeekAgo }, status: 'COMPLETADO' } }),
          prisma.order.aggregate({ _sum: { totalAmount: true }, where: { createdAt: { gte: oneWeekAgo }, status: 'COMPLETADO' } }),
          prisma.userProfile.count({ where: { createdAt: { gte: oneWeekAgo } } })
        ]);

        const admins = await prisma.userProfile.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
        for (const admin of admins) {
          await prisma.notification.create({
            data: {
              userId: admin.id,
              type: 'SYSTEM',
              title: '�Y"S Reporte Semanal MiLocal',
              message: `Resumen Semanal: ${weeklyOrders} ventas completadas. GMV: $${weeklyGMV._sum.totalAmount || 0}. ${newUsers} nuevos usuarios.`,
              actionUrl: '/admin/dashboard',
              priority: 'MEDIUM'
            }
          });
        }
        results.tasks.weeklyReport = { success: true, orders: weeklyOrders, gmv: Number(weeklyGMV._sum.totalAmount || 0), newUsers };
      } catch (e: any) {
        logger.error("  ÑO Error en weekly-report", { ...logCtx, error: e.message });
        results.tasks.weeklyReport = { success: false, error: 'Error interno' };
      }
    }

    // 13. RECURRING ORDERS (FIX-13/20)
    try {
      logger.info("  - Ejecutando: recurring-orders", logCtx);
      const res = await executeRecurringOrdersInternal();
      results.tasks.recurringOrders = { success: true, ...res };
    } catch (e: any) {
      logger.error("  ÑO Error en recurring-orders", { ...logCtx, error: e.message });
      results.tasks.recurringOrders = { success: false, error: 'Error interno' };
    }

    logger.info("�Y�- Master Cron Job Finalizado.", logCtx);
    return NextResponse.json(results);

  } catch (error: any) {
    logger.error("�Y'� Error Crítico en Master Cron Job", { ...logCtx, error: error.message });
    return NextResponse.json({ success: false, error: 'Error interno del servidor' }, { status: 500 });
  }
}

