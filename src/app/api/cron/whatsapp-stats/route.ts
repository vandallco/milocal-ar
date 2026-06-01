import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { getWhatsAppRoutingStats } from '@/lib/whatsapp-routing';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Endpoint de monitoreo de la cola de WhatsApp.
 * Retorna estadísticas para dashboard de admin.
 * Acepta: CRON_SECRET (Vercel Cron) o sesión activa de ADMIN.
 */
export async function GET(req: NextRequest) {
  // Validar acceso: CRON_SECRET O sesión admin
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const vercelSecret = req.headers.get('x-vercel-cron-secret');
    const authHeader = req.headers.get('authorization');
    const isVercelCron = vercelSecret === cronSecret;
    const isBearerAuth = authHeader === `Bearer ${cronSecret}`;

    if (!isVercelCron && !isBearerAuth) {
      // Fallback: verificar sesión de admin (dashboard de monitoreo)
      const session = await getServerSession(authOptions);
      if (!session || session.user?.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }
  }
  try {
    const [
      pending,
      sending,
      sentToday,
      failedToday,
      sentTotal,
      failedTotal,
    ] = await Promise.all([
      prisma.whatsAppMessageQueue.count({ where: { status: 'pending' } }),
      prisma.whatsAppMessageQueue.count({ where: { status: 'sending' } }),
      prisma.whatsAppMessageQueue.count({
        where: {
          status: 'sent',
          lastAttempt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.whatsAppMessageQueue.count({
        where: {
          status: 'failed',
          lastAttempt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.whatsAppMessageQueue.count({ where: { status: 'sent' } }),
      prisma.whatsAppMessageQueue.count({ where: { status: 'failed' } }),
    ]);

    const oldestPending = await prisma.whatsAppMessageQueue.findFirst({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    });

    const routingStats = getWhatsAppRoutingStats();

    return NextResponse.json({
      queue: {
        pending,
        sending,
        sentToday,
        failedToday,
        sentTotal,
        failedTotal,
        oldestPending: oldestPending?.createdAt || null,
      },
      routing: routingStats,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[WhatsApp Stats] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

