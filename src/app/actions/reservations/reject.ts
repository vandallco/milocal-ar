'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { notifyOrderCancelled } from '@/lib/notification-generator';
import { revalidatePath } from 'next/cache';

/**
 * Rechaza una reserva de kiosquero por parte del Mayorista, liberando el stock e ingresando el motivo
 */
export async function rejectReservationAction(orderId: string, reason: string) {
  const session = await requireRole(['MAYORISTA', 'ADMIN']);
  const wholesalerId = session.user.id;

  if (!reason || reason.trim().length === 0) {
    return { success: false, error: 'El motivo de rechazo es obligatorio.' };
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        items: true,
        retailer: true
      }
    });

    if (!order) {
      return { success: false, error: 'La reserva no existe.' };
    }

    if (order.wholesalerId !== wholesalerId && session.user.role !== 'ADMIN') {
      return { success: false, error: 'No tenés permisos sobre esta reserva.' };
    }

    if (order.status === 'rejected' || order.status === 'COMPLETADO') {
      return { success: false, error: 'El pedido ya ha sido finalizado.' };
    }

    // Actualizar estado a rejected y liberar stock atómicamente
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // 1. Devolver stock a las ofertas
      for (const item of order.items) {
        if (order.offerId) {
          // Validar que la oferta exista
          const offer = await tx.offer.findUnique({ where: { id: order.offerId } });
          if (offer) {
            await tx.offer.update({
              where: { id: order.offerId },
              data: { stockQty: { increment: item.quantity } }
            });
          }
        }
      }

      // 2. Cambiar estado de la orden y guardar motivo
      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'rejected',
          notes: order.notes ? `${order.notes}\n[RECHAZO]: ${reason}` : `[RECHAZO]: ${reason}`,
          updatedAt: new Date()
        }
      });
    });

    // Notificar al kiosquero
    await notifyOrderCancelled(
      order.id, 
      order.retailerId, 
      session.user.storeName || 'Distribuidora',
      reason
    );

    revalidatePath('/mayorista/pedidos');
    revalidatePath('/minorista/reservas');

    return { success: true, order: updatedOrder };
  } catch (error: any) {
    console.error('Error al rechazar reserva:', error);
    return { success: false, error: error.message || 'Error técnico al rechazar la reserva.' };
  }
}

