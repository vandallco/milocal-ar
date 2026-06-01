'use server';

import { requireRole, requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { notifyOrderStatusChange } from "@/lib/notification-engine";
import { logFromSession } from '@/lib/activity-logger';
import { logger } from "@/lib/logger";
import { eventBus, AppEvents } from "@/lib/events/event-bus";
import { headers } from "next/headers";
import { awardMilestonePoints } from "./growth";
import { logAction } from "@/lib/audit";

export async function updateWholesaleOrderStatus(orderId: string, newStatus: OrderStatus) {
  const reqHeaders = await headers();
  const requestId = reqHeaders.get("x-request-id");
  const logCtx = { requestId, action: 'updateWholesaleOrderStatus', orderId, newStatus };

  // FIX-16: Auth estricto con requireRole
  const session = await requireRole(['MAYORISTA', 'ADMIN']);
  const wholesalerId = session.user.id;

  // Validación Zod
  const schema = z.object({
    orderId: z.string().min(1, "ID de pedido inválido"),
    newStatus: z.nativeEnum(OrderStatus)
  });
  const validated = schema.safeParse({ orderId, newStatus });
  if (!validated.success) throw new Error(validated.error.issues[0].message);

  // 2. Seguridad: Validar que la orden pertenezca al Mayorista actual
  const order = await prisma.order.findUnique({
    where: { id: orderId }
  });

  if (!order) throw new Error("Pedido no encontrado.");
  
  if (order.wholesalerId !== wholesalerId) {
    throw new Error("No tienes autoridad sobre este pedido ajeno.");
  }

  // 3. Validaciones de Estado (B2B Guardrails)
  if (order.status === 'COMPLETADO' || order.status === 'CANCELLED') {
    throw new Error("No se puede modificar un pedido finalizado.");
  }

  // 3. Update atómico + Lógica de Puntos Universal
  try {
     const result = await prisma.$transaction(async (tx) => {
        const updatedOrder = await tx.order.update({
           where: { id: orderId },
           data: { status: newStatus },
           include: {
             items: {
               include: {
                 product: true
               }
             }
           }
        });

        // Si pasa a ACCEPTED, verificamos si requiere seña.
        // En el pivote, si el método de pago es EFECTIVO (o senaAmount == 0),
        // creamos automáticamente la transacción en estado 'SENADO' para habilitar el flujo interactivo de QR/GPS.
        if (newStatus === 'ACCEPTED') {
          const existingTx = await tx.transaction.findUnique({
            where: { orderId: updatedOrder.id }
          });
          
          if (!existingTx) {
            const platformFeeRate = 0.005; // 0.5% comisión de plataforma
            const platformFee = Number(updatedOrder.totalAmount) * platformFeeRate;

            // Crear la transacción de escrow con senaAmount 0
            await tx.transaction.create({
              data: {
                orderId: updatedOrder.id,
                buyerId: updatedOrder.retailerId,
                vendorId: updatedOrder.wholesalerId!,
                totalAmount: Number(updatedOrder.totalAmount),
                platformFee,
                platformFeeRate,
                senaAmount: 0,
                senaPaidAt: new Date(),
                mpPaymentId: 'EFECTIVO_CERO_SEÑA',
                status: 'SENADO', // Inicializado directamente en SENADO (seña pagada = 0) para habilitar check-in
                autoAcceptDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000)
              }
            });

            // Marcar el pedido como pagado ya que la seña (0) fue saldada
            await tx.order.update({
              where: { id: updatedOrder.id },
              data: { isPaid: true }
            });
            
            // Actualizar el estado de updatedOrder local para que los procesos siguientes sepan que está en SENADO/isPaid
            updatedOrder.isPaid = true;
          }
        }

        // Si se marca como Entregado, sumamos reputación a todos los actores
        if (newStatus === 'COMPLETADO') {
           const pointGain = updatedOrder.isFlash ? 25 : 10;
           
           // A. Puntos para el Minorista (Comprador)
           await tx.userProfile.update({
             where: { id: updatedOrder.retailerId },
             data: { loyaltyPoints: { increment: pointGain } }
           });

           // B. Puntos para el Mayorista (Vendedor)
           await tx.userProfile.update({
             where: { id: updatedOrder.wholesalerId! },
             data: { loyaltyPoints: { increment: pointGain } }
           });

           // C. Puntos para las Fábricas (Dueños de marca)
           // Obtenemos fábricas únicas involucradas en este pedido
           const factoryIds = Array.from(new Set(
             updatedOrder.items
               .map(it => it.product.factoryId)
               .filter(id => id !== null)
           )) as string[];

           for (const factoryId of factoryIds) {
             await tx.userProfile.update({
               where: { id: factoryId },
               data: { loyaltyPoints: { increment: 5 } } // Prestigio de marca
             });
           }

           // D. Sincronización de Stock Unificada (MiLocal.AR)
           const buyer = await tx.userProfile.findUnique({
             where: { id: updatedOrder.retailerId },
             select: { role: true }
           });

           for (const item of updatedOrder.items) {
              if (buyer?.role === 'MAYORISTA') {
                 // Si el comprador es Mayorista, necesita una PriceList para su inventario
                 let priceList = await tx.priceList.findFirst({
                   where: { userId: updatedOrder.retailerId, isActive: true }
                 });

                 // Si no tiene, creamos una por defecto
                 if (!priceList) {
                   priceList = await tx.priceList.create({
                     data: {
                       userId: updatedOrder.retailerId,
                       tierName: "Lista Base Autónoma",
                       isActive: true
                     }
                   });
                 }

                 // Sumamos a su Inventory usando la clave única [productId, priceListId]
                 await tx.inventory.upsert({
                   where: {
                     productId_priceListId: {
                       productId: item.productId,
                       priceListId: priceList.id
                     }
                   },
                   update: {
                     stockQty: { increment: item.quantity },
                     wholesalePrice: item.unitPrice 
                   },
                   create: {
                     wholesalerId: updatedOrder.retailerId,
                     productId: item.productId,
                     priceListId: priceList.id,
                     stockQty: item.quantity,
                     wholesalePrice: item.unitPrice
                   }
                 });
              } else {
                 // Si el comprador es Minorista (o default), sumamos a RetailStock
                 await tx.retailStock.upsert({
                   where: {
                      retailerId_productId: {
                         retailerId: updatedOrder.retailerId,
                         productId: item.productId
                      }
                   },
                   update: {
                      currentStock: { increment: item.quantity },
                      averageCost: item.unitPrice 
                   },
                   create: {
                      retailerId: updatedOrder.retailerId,
                      productId: item.productId,
                      currentStock: item.quantity,
                      localPrice: item.unitPrice.mul(1.25), 
                      averageCost: item.unitPrice
                   }
                 });
              }
           }

           // E. Gamificación (P20): Hito de 10 pedidos
           const ordersCount = await tx.order.count({
             where: { retailerId: updatedOrder.retailerId, status: 'COMPLETADO' }
           });
           if (ordersCount === 10) {
             await awardMilestonePoints(updatedOrder.retailerId, 'TEN_ORDERS');
           }
        }

        // Registrar Cambio de Estado (Dentro de la transacción para integridad)
        await tx.activityLog.create({
          data: {
            action: 'ORDER_STATUS_CHANGE',
            userId: session.user.id,
            userRole: session.user.role as any,
            entity: 'Order',
            entityId: orderId,
            details: JSON.stringify({ oldStatus: order.status, newStatus, reason: 'manual_update' })
          }
        });

        return updatedOrder;
     });

      // Post-Procesamiento (Fuera de la transacción)
      if (newStatus === 'COMPLETADO') {
        try {
          const { generateInvoice } = await import('@/app/actions/invoices');
          await generateInvoice(orderId);
        } catch (invoiceErr) {
          logger.error('Error generando factura post-entrega', { orderId, error: (invoiceErr as any).message });
        }
      }

      // EDA: Emitir evento
      eventBus.emit(AppEvents.ORDER_STATUS_CHANGED, {
        orderId,
        oldStatus: order.status,
        status: newStatus,
        wholesalerId,
        requestId
      });

      // Registro de Auditoría (AuditLog)
      await logAction({
        userId: wholesalerId,
        userRole: session.user.role,
        action: newStatus === 'CANCELLED' ? 'CANCEL_ORDER' : (newStatus === 'ACCEPTED' ? 'CONFIRM_ORDER' : 'UPDATE_STOCK'),
        resourceType: 'Order',
        resourceId: orderId,
        metadata: { oldStatus: order.status, newStatus },
      });

      // 4. Revalidar vistas
      revalidatePath("/mayorista");
      revalidatePath("/mayorista/pedidos");
      revalidatePath("/minorista/pedidos");
      revalidatePath("/shared/profile");

      return { success: true, newStatus: result.status };
  } catch (error: any) { if (error.message === "redirected") throw error;
    logger.error('Error en updateWholesaleOrderStatus', { ...logCtx, error: error.message });
    return { success: false, error: "Error interno al procesar el cambio de estado." };
  }

}

/**
 * Server Action: Aceptación masiva de pedidos (Mesa de Control)
 */
export async function bulkAcceptOrders(orderIds: string[]) {
    const results = [];
    for (const id of orderIds) {
        try {
            const res = await updateWholesaleOrderStatus(id, 'ACCEPTED');
            results.push({ id, ...res });
        } catch (err) {
            results.push({ id, success: false, error: (err as Error).message });
        }
    }
    return results;
}

/**
 * Server Action: Obtener ítems de un pedido anterior para repetir
 */
export async function getOrderItemsForRepeat(orderId: string) {
  try {
    const session = await requireAuth();
    
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: {
              include: {
                tierPrices: true
              }
            }
          }
        },
        wholesaler: true
      }
    });


    if (!order) throw new Error("Pedido no encontrado");
    if (order.retailerId !== session.user.id) throw new Error("No tienes permiso para repetir este pedido");

    // Formatear ítems para el carrito
    const cartItems = order.items.map(item => {
      return {
        id: item.productId,
        wholesalerId: order.wholesalerId!,
        wholesalerName: order.wholesaler?.storeName || 'Proveedor',
        name: item.product.name,
        price: Number(item.unitPrice),
        quantity: item.quantity,
        tierPrices: item.product.tierPrices.map(t => ({ minQty: t.minQty, price: Number(t.price) }))
      };
    });


    return { success: true, items: cartItems };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

