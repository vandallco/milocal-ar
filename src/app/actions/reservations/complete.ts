'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { notifyOrderCompleted } from '@/lib/notification-generator';
import { revalidatePath } from 'next/cache';

/**
 * Marca una reserva de kiosquero como entregada, otorgando puntos de fidelidad
 */
export async function completeReservationAction(orderId: string) {
  const session = await requireRole(['MAYORISTA', 'ADMIN']);
  const wholesalerId = session.user.id;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { retailer: true }
    });

    if (!order) {
      return { success: false, error: 'La reserva no existe.' };
    }

    if (order.wholesalerId !== wholesalerId && session.user.role !== 'ADMIN') {
      return { success: false, error: 'No tenés permisos sobre esta reserva.' };
    }

    if (order.status !== 'confirmed') {
      return { success: false, error: 'Solo se pueden entregar reservas previamente confirmadas.' };
    }

    // Actualizar estado y otorgar puntos de fidelidad atómicamente
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // A. Actualizar estado
      const ord = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'COMPLETADO',
          updatedAt: new Date()
        }
      });

      // B. Otorgar 10 puntos de lealtad al minorista
      await tx.userProfile.update({
        where: { id: order.retailerId },
        data: { loyaltyPoints: { increment: 10 } }
      });

      // C. Otorgar 10 puntos de lealtad al mayorista
      if (order.wholesalerId) {
        await tx.userProfile.update({
          where: { id: order.wholesalerId },
          data: { loyaltyPoints: { increment: 10 } }
        });
      }

      return ord;
    });

    // Notificar al kiosquero
    await notifyOrderCompleted(order.id, order.retailerId, session.user.storeName || 'Distribuidora');

    revalidatePath('/mayorista/pedidos');
    revalidatePath('/minorista/reservas');

    return { success: true, order: updatedOrder };
  } catch (error: any) {
    console.error('Error al completar entrega de reserva:', error);
    return { success: false, error: error.message || 'Error técnico al completar la entrega.' };
  }
}

