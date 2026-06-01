'use server';

import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { notifyOrderConfirmed } from '@/lib/notification-generator';
import { revalidatePath } from 'next/cache';

/**
 * Confirma una reserva de kiosquero por parte del Mayorista
 */
export async function confirmReservationAction(orderId: string) {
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

    if (order.status !== 'pending_mayorista' && order.status !== 'PENDING') {
      return { success: false, error: `No se puede confirmar una reserva en estado: ${order.status}` };
    }

    // Actualizar estado a confirmed
    const updatedOrder = await prisma.$transaction(async (tx) => {
      return await tx.order.update({
        where: { id: orderId },
        data: { 
          status: 'confirmed',
          updatedAt: new Date()
        }
      });
    });

    // Notificar al kiosquero
    await notifyOrderConfirmed(order.id, order.retailerId, session.user.storeName || 'Distribuidora');

    revalidatePath('/mayorista/pedidos');
    revalidatePath('/minorista/reservas');
    
    return { success: true, order: updatedOrder };
  } catch (error: any) {
    console.error('Error al confirmar reserva:', error);
    return { success: false, error: error.message || 'Error técnico al confirmar la reserva.' };
  }
}

