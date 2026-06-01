'use server';

import { requireAuth, requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { z } from "zod";
import { logger } from "@/lib/logger";

/**
 * FEATURE-03: Crear un pedido recurrente
 */
export async function createRecurringOrder(params: {
  name: string;
  items: Array<{ productId: string; quantity: number; wholesalerId: string }>;
  frequencyDays: number;
  deliveryDayOfWeek?: number;
}) {
  const session = await requireAuth();
  if (session.user.role !== 'MINORISTA') {
    throw new Error("Solo los minoristas pueden crear pedidos recurrentes.");
  }

  const schema = z.object({
    name: z.string().min(2).max(100),
    items: z.array(z.object({
      productId: z.string().uuid(),
      quantity: z.number().int().positive(),
      wholesalerId: z.string().uuid(),
    })).min(1),
    frequencyDays: z.number().int().min(1).max(365),
    deliveryDayOfWeek: z.number().int().min(1).max(7).optional(),
  });

  try {
    const validated = schema.parse(params);
    const retailerId = session.user.id;
    const createdIds: string[] = [];

    // FIX-04: Crear un pedido recurrente POR CADA ítem del carrito recurrente
    for (const item of validated.items) {
      const recurring = await prisma.recurringOrder.create({
        data: {
          retailerId,
          wholesalerId: item.wholesalerId,
          productId: item.productId,
          quantity: item.quantity,
          frequencyDays: validated.frequencyDays,
          isActive: true,
          nextExecutionAt: new Date(Date.now() + validated.frequencyDays * 24 * 60 * 60 * 1000),
        }
      });
      createdIds.push(recurring.id);
    }

    return { success: true, recurringIds: createdIds };
  } catch (error: any) {
    logger.error("[recurring] Error creando pedido recurrente", { error: error.message });
    throw new Error(error.message || "Error al crear pedido recurrente.");
  }
}

/**
 * FEATURE-03: Listar pedidos recurrentes del usuario actual
 */
export async function getRecurringOrders() {
  const session = await requireAuth();

  try {
    const where = session.user.role === 'MINORISTA'
      ? { retailerId: session.user.id }
      : { wholesalerId: session.user.id };

    const recurrents = await prisma.recurringOrder.findMany({
      where,
      include: {
        product: { select: { name: true, brand: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { success: true, recurrents };
  } catch (error: any) {
    logger.error("[recurring] Error listando pedidos recurrentes", { error: error.message });
    throw new Error("Error al obtener pedidos recurrentes.");
  }
}

/**
 * FEATURE-03: Activar o desactivar un pedido recurrente
 */
export async function toggleRecurringOrder(recurringOrderId: string) {
  const session = await requireAuth();

  try {
    const validId = z.string().uuid().parse(recurringOrderId);

    const recurring = await prisma.recurringOrder.findUnique({
      where: { id: validId }
    });

    if (!recurring) throw new Error("Pedido recurrente no encontrado.");
    if (recurring.retailerId !== session.user.id) throw new Error("No autorizado.");

    const updated = await prisma.recurringOrder.update({
      where: { id: validId },
      data: { isActive: !recurring.isActive }
    });

    return { success: true, isActive: updated.isActive };
  } catch (error: any) {
    logger.error("[recurring] Error toggling pedido recurrente", { recurringOrderId, error: error.message });
    throw new Error(error.message || "Error al actualizar pedido recurrente.");
  }
}

/**
 * FEATURE-03: Ejecutar pedidos recurrentes activos (llamado por Cron)
 */
export async function executeRecurringOrders() {
  await requireRole(['ADMIN']);
  return await executeRecurringOrdersInternal();
}

/**
 * Versión interna para Cron Job (sin requireRole)
 */
export async function executeRecurringOrdersInternal() {

  const now = new Date();

  const actives = await prisma.recurringOrder.findMany({
    where: { 
      isActive: true,
      nextExecutionAt: { lte: now }
    },
    include: {
      product: { select: { name: true } },
    }
  });

  let created = 0;
  let failed = 0;

  for (const recurring of actives) {
    try {
      // Verificar stock
      const inventory = await prisma.inventory.findFirst({
        where: {
          productId: recurring.productId,
          wholesalerId: recurring.wholesalerId,
          stockQty: { gte: recurring.quantity }
        }
      });

      if (!inventory) {
        // No hay stock �?" notificar al minorista
        await prisma.notification.create({
          data: {
            userId: recurring.retailerId,
            type: 'SYSTEM',
            title: '�s�️ Pedido Recurrente Sin Stock',
            message: `Tu pedido recurrente "${recurring.product?.name || 'Producto'}" no pudo procesarse por falta de stock.`,
            actionUrl: '/minorista/pedidos',
            priority: 'MEDIUM',
          }
        });

        // Actualizar próxima ejecución para reintentar mañana o según frecuencia
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + 1); // Reintentar mañana si falló por stock
        
        await prisma.recurringOrder.update({
          where: { id: recurring.id },
          data: { 
            nextExecutionAt: nextDate,
            lastExecutedAt: now
          }
        });
        failed++;
        continue;
      }

      // Crear orden y descontar stock AT�"MICAMENTE (FIX-05)
      const config = await prisma.systemConfig.findUnique({ where: { key: 'COMMISSION_RATE' } });
      const feeRate = config ? Number(config.value) : 0.005;

      await prisma.$transaction(async (tx) => {
        // 1. Descontar stock
        const updateRes = await tx.inventory.updateMany({
          where: {
            productId: recurring.productId,
            wholesalerId: recurring.wholesalerId,
            stockQty: { gte: recurring.quantity }
          },
          data: { stockQty: { decrement: recurring.quantity } }
        });

        if (updateRes.count === 0) throw new Error("Stock insuficiente (race condition)");

        // 2. Crear orden
        await tx.order.create({
          data: {
            retailerId: recurring.retailerId,
            wholesalerId: recurring.wholesalerId,
            status: 'PENDING',
            totalAmount: Number(inventory.wholesalePrice) * recurring.quantity,
            platformCpaFee: Number(inventory.wholesalePrice) * recurring.quantity * feeRate,
            recurringOrderId: recurring.id,
            isPaid: false,
            paymentStatus: 'PENDING',
            items: {
              create: [{
                productId: recurring.productId,
                quantity: recurring.quantity,
                unitPrice: inventory.wholesalePrice,
              }]
            }
          }
        });
      });

      // Calcular próxima ejecución real basada en frequencyDays
      const nextExecution = new Date();
      nextExecution.setDate(nextExecution.getDate() + recurring.frequencyDays);

      await prisma.recurringOrder.update({
        where: { id: recurring.id },
        data: { 
          lastExecutedAt: now,
          nextExecutionAt: nextExecution
        }
      });

      created++;
    } catch (error: any) {
      logger.error("[recurring] Error ejecutando pedido recurrente", { recurringId: recurring.id, error: error.message });
      failed++;
    }
  }

  logger.info(`[recurring] Ejecución completada: ${created} creados, ${failed} fallidos`);
  return { created, failed };
}

