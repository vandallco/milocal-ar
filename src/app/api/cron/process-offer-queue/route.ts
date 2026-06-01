import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { consumeCredits, getBalance } from '@/lib/credits';

// GET endpoint called by Vercel Cron (or external cron service)
// Runs daily at 00:01 AM Argentina time (UTC 3:01 AM)
export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const pendingItems = await prisma.offerQueue.findMany({
      where: {
        processed: false,
        processAt: { lte: new Date() }
      }
    });

    let processedCount = 0;
    for (const item of pendingItems) {
      const userBalance = await getBalance(item.userId);
      if (userBalance >= item.credits) {
        // Consumir créditos (Wrapper consumeCredits con amount y reason)
        const consumeResult = await consumeCredits(item.userId, item.credits, item.reason, { offerId: item.offerId });
        
        if (consumeResult.success && !consumeResult.queued) {
          // Activar la oferta asociada
          if (item.offerId) {
            await prisma.offer.update({
              where: { id: item.offerId },
              data: { isActive: true }
            });
          }

          // Marcar como procesado en la cola
          await prisma.offerQueue.update({
            where: { id: item.id },
            data: {
              processed: true,
              processedAt: new Date(),
              status: 'processed'
            }
          });
          processedCount++;
        } else {
          // Si por alguna razón se vuelve a encolar, lo dejamos pendiente
          await prisma.offerQueue.update({
            where: { id: item.id },
            data: {
              status: 'pending'
            }
          });
        }
      } else {
        // Marcar como fallido en la cola por falta de balance
        await prisma.offerQueue.update({
          where: { id: item.id },
          data: {
            processed: true,
            processedAt: new Date(),
            status: 'failed'
          }
        });

        // Notificar al usuario por créditos insuficientes
        await prisma.notification.create({
          data: {
            userId: item.userId,
            type: 'SYSTEM',
            title: 'ÑO Publicación Programada Fallida',
            message: `No pudimos publicar tu oferta programada debido a que no tienes créditos suficientes (Requeridos: ${item.credits}).`,
            priority: 'HIGH'
          }
        });
      }
    }

    return NextResponse.json({ success: true, processed: processedCount, total: pendingItems.length });
  } catch (error: any) {
    console.error('Error in cron process-offer-queue:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

