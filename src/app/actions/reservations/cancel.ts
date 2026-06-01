'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { notifyOrderCancelled } from '@/lib/notification-generator';
import { revalidatePath } from 'next/cache';

/**
 * Permite a un minorista cancelar su propia reserva pendiente, liberando el stock
 */
export async function cancelReservationAction(orderId: string) {
  const session = await requireRole(['MINORISTA', 'ADMIN']);
  const retailerId = session.user.id;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        items: true,
        retailer: true,
        wholesaler: true
      }
    });

    if (!order) {
      return { success: false, error: 'La reserva no existe.' };
    }

    if (order.retailerId !== retailerId && session.user.role !== 'ADMIN') {
      return { success: false, error: 'No tenés permisos sobre esta reserva.' };
    }

    if (order.status !== 'pending_mayorista' && order.status !== 'PENDING') {
      return { success: false, error: 'Solo se pueden cancelar reservas en estado pendiente.' };
    }

    // Cancelar la orden y devolver stock de forma atómica
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // 1. Devolver stock a las ofertas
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

      // 2. Cambiar estado a CANCELLED
      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          updatedAt: new Date()
        }
      });
    });

    // Notificar al mayorista (si tiene whatsappNumber o in-app)
    if (order.wholesalerId) {
      await notifyOrderCancelled(
        order.id,
        order.wholesalerId,
        order.retailer.storeName || 'Kiosquero',
        'Cancelado por el comprador.'
      );
    }

    revalidatePath('/minorista/reservas');
    revalidatePath('/mayorista/pedidos');

    return { success: true, order: updatedOrder };
  } catch (error: any) {
    console.error('Error al cancelar reserva:', error);
    return { success: false, error: error.message || 'Error técnico al cancelar la reserva.' };
  }
}

