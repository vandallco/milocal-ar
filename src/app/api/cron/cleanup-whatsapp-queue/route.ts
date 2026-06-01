import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';

/**
 * Limpieza diaria de la cola de WhatsApp.
 * - Elimina mensajes enviados con más de 7 días
 * - Elimina mensajes fallidos con más de 30 días
 * - Elimina mensajes cancelados con más de 3 días
 * - Elimina mensajes entrantes (dedup) con más de 30 días
 *
 * Ejecutar via Vercel Cron: 0 3 * * * (todos los días a las 3 AM)
 */
export async function GET(req: NextRequest) {
  // Validar CRON_SECRET para evitar ejecuciones no autorizadas
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const vercelSecret = req.headers.get('x-vercel-cron-secret');
    const authHeader = req.headers.get('authorization');
    const isVercelCron = vercelSecret === cronSecret;
    const isBearerAuth = authHeader === `Bearer ${cronSecret}`;
    if (!isVercelCron && !isBearerAuth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }
  try {
    const now = new Date();

    // 1. Limpiar mensajes enviados (>7 días)
    const sentCutoff = new Date(now);
    sentCutoff.setDate(sentCutoff.getDate() - 7);
    const deletedSent = await prisma.whatsAppMessageQueue.deleteMany({
      where: { status: 'sent', lastAttempt: { lt: sentCutoff } }, // Nota: En el modelo de Prisma es lastAttempt o sentAt. Revisemos.
    });

    // 2. Limpiar mensajes fallidos (>30 días)
    const failedCutoff = new Date(now);
    failedCutoff.setDate(failedCutoff.getDate() - 30);
    const deletedFailed = await prisma.whatsAppMessageQueue.deleteMany({
      where: { status: 'failed', createdAt: { lt: failedCutoff } },
    });

    // 3. Limpiar mensajes cancelados (>3 días)
    const cancelledCutoff = new Date(now);
    cancelledCutoff.setDate(cancelledCutoff.getDate() - 3);
    const deletedCancelled = await prisma.whatsAppMessageQueue.deleteMany({
      where: { status: 'cancelled', createdAt: { lt: cancelledCutoff } },
    });

    // 4. Limpiar mensajes entrantes dedup (>30 días)
    const inboundCutoff = new Date(now);
    inboundCutoff.setDate(inboundCutoff.getDate() - 30);
    const { cleanupOldInboundMessages } = await import('@/lib/whatsapp-dedup');
    const deletedInbound = await cleanupOldInboundMessages(30);

    // 5. Re-enqueue mensajes stuck en "sending" por más de 5 minutos
    const stuckCutoff = new Date(now);
    stuckCutoff.setMinutes(stuckCutoff.getMinutes() - 5);
    const unstuck = await prisma.whatsAppMessageQueue.updateMany({
      where: { status: 'sending', updatedAt: { lt: stuckCutoff } },
      data: { status: 'pending' },
    });

    return NextResponse.json({
      deletedSent: deletedSent.count,
      deletedFailed: deletedFailed.count,
      deletedCancelled: deletedCancelled.count,
      deletedInbound,
      unstuck: unstuck.count,
      message: 'Cleanup completed successfully',
    });
  } catch (error: any) {
    console.error('[WhatsApp Queue Cleanup] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

