'use server';

import { logger } from '@/lib/logger';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { revalidatePath } from "next/cache";
import { addDays } from "date-fns";

/**
 * FEATURE-03: Crear una subscripcín a reposicín autom�tica
 */
export async function createRecurringOrder(data: {
  productId: string;
  wholesalerId: string;
  quantity: number;
  frequencyDays: number;
}) {
  try {
    const session = await requireAuth();
    if (session.user.role !== 'MINORISTA') throw new Error('Solo minoristas pueden crear suscripciones.');

    const nextExecutionAt = addDays(new Date(), data.frequencyDays);

    const recurring = await prisma.recurringOrder.create({
      data: {
        retailerId: session.user.id,
        wholesalerId: data.wholesalerId,
        productId: data.productId,
        quantity: data.quantity,
        frequencyDays: data.frequencyDays,
        nextExecutionAt,
      }
    });

    revalidatePath('/minorista/pedidos');
    return { success: true, recurring };
  } catch (error: any) {
    return { success: false, error: error.message || 'Error al crear suscripcín.' };
  }
}

/**
 * FEATURE-03: Obtener suscripciones activas
 */
export async function getMyRecurringOrders() {
  try {
    const session = await requireAuth();
    const orders = await prisma.recurringOrder.findMany({
      where: { 
        retailerId: session.user.id,
        isActive: true 
      },
      include: {
        product: { select: { name: true, brand: true } },
        wholesaler: { select: { storeName: true } }
      },
      orderBy: { nextExecutionAt: 'asc' }
    });
    return { success: true, orders };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * FEATURE-03: Procesar suscripciones vencidas (Para el CRON Job)
 */
export async function processDueRecurringOrders() {
  const now = new Date();
  
  try {
    // Buscar suscripciones que deben ejecutarse hoy o antes
    const dueOrders = await prisma.recurringOrder.findMany({
      where: {
        isActive: true,
        nextExecutionAt: { lte: now }
      },
      include: {
        product: true,
        wholesaler: true
      }
    });

    let executedCount = 0;

    for (const sub of dueOrders) {
      await prisma.$transaction(async (tx) => {
        // 1. Generar la Orden real
        await tx.order.create({
          data: {
            retailerId: sub.retailerId,
            wholesalerId: sub.wholesalerId,
            totalAmount: Number(sub.product.bulkPrice || 0) * sub.quantity, // Simplificacín
            status: 'PENDING',
            paymentMethod: 'EFECTIVO', // Por defecto para suscripciones
            items: {
              create: [{
                productId: sub.productId,
                quantity: sub.quantity,
                unitPrice: sub.product.bulkPrice || 0
              }]
            }
          }
        });

        // 2. Actualizar la fecha de pr�xima ejecucín
        await tx.recurringOrder.update({
          where: { id: sub.id },
          data: {
            lastExecutedAt: now,
            nextExecutionAt: addDays(now, sub.frequencyDays)
          }
        });
      });
      executedCount++;
    }

    return { success: true, executedCount };
  } catch (error: any) {
    logger.error('Error in processDueRecurringOrders:', error);
    return { success: false, error: error.message };
  }
}

