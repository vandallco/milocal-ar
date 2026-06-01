'use server';

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { notifyNewOrder } from "@/lib/notification-engine";
import { createNotification } from "./notifications";
import { awardMilestonePoints } from './growth';
import { revalidatePath } from "next/cache";
import { PLATFORM_CONFIG } from "@/lib/constants";
import { getPlatformConfig } from "@/lib/platform-config";
import { generateOrderHash } from '@/lib/integrity-hash';
import { logFromSession } from '@/lib/activity-logger';
import { checkProvinceActive } from "@/lib/guards/province-guard";
import { OrderItemSchema, CartItemSchema } from "@/lib/validations/order.schema";
import { logger } from "@/lib/logger";
import { eventBus, AppEvents } from "@/lib/events/event-bus";
import { initEventBus } from "@/lib/events/init";
import { headers } from "next/headers";
import { checkoutRateLimit } from "@/lib/ratelimit";
import { runCheckoutSecurityCheck } from "@/lib/security-engine";
import { calculateShippingCost } from "@/lib/shipping-engine";
import { z } from "zod";
import { createOrderSchema, checkoutSingleOfferSchema } from "@/lib/validations/order.schema";
import { validateInput } from "@/lib/validations/validate";
import { logAction } from "@/lib/audit";
import { withErrorHandling } from "@/lib/server-action-wrapper";
import { withRetry } from "@/lib/retry";
import { mpPreference } from "@/lib/mercadopago";

// Tipamos los datos crudos que vienen del Cliente (Zustand Cart)
type CartPayload = z.infer<typeof CartItemSchema>;

async function submitOrderInternal(
  cartItems: CartPayload[], 
  deliveryType: "DOMICILIO" | "RETIRO" = "RETIRO",
  paymentMethod: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA" | "QR" = "EFECTIVO",
  globalCouponCode?: string
) {
  const reqHeaders = await headers();
  const requestId = reqHeaders.get("x-request-id");

  const logCtx = { requestId, action: 'submitOrder' };
  
  initEventBus(); // Asegurar handlers inicializados
  // 1. Identidad y Sesión
  const session = await requireAuth();
  
  if (session.user.role !== "MINORISTA" && session.user.role !== "MAYORISTA") throw new Error("Acceso denegado.");
  if (!cartItems || cartItems.length === 0) throw new Error("Carrito vacío.");

  const retailerId = session.user.id;

  // Rate limiting por usuario con createLimiter (Upstash)
  const { createLimiter, checkRateLimit } = await import("@/lib/ratelimit");
  const rateLimit = await checkRateLimit(retailerId, createLimiter);
  if (!rateLimit.success) {
    const waitSeconds = Math.ceil((rateLimit.reset - Date.now()) / 1000);
    throw new Error(`Creaste muchos pedidos recientemente. Esperá ${waitSeconds} segundo${waitSeconds > 1 ? 's' : ''}.`);
  }

  // Validación y sanitización estricta Zod (P26)
  const validatedData = validateInput(createOrderSchema, {
    items: cartItems,
    deliveryType,
    paymentMethod
  });

  // Chequeo de Seguridad y Anomalías
  await runCheckoutSecurityCheck(retailerId, cartItems);
  
  const groupedItems = validatedData.items.reduce((acc, item) => {
    if (!acc[item.wholesalerId]) acc[item.wholesalerId] = [];
    acc[item.wholesalerId].push(item);
    return acc;
  }, {} as Record<string, typeof validatedData.items>);

  const PLATFORM_FEE = await getPlatformConfig('COMMISSION_RATE');

  // Envolver la transacción Prisma en reintentos ante desconexión
  const transactionResult = await withRetry(() =>
    prisma.$transaction(async (tx) => {
      // 1. Crear Orden Padre (Master Order)
      const parentOrder = await tx.order.create({
        data: {
          retailerId,
          status: 'PENDING',
          totalAmount: 0,
          deliveryType: validatedData.deliveryType,
          paymentMethod: validatedData.paymentMethod,
          isSubOrder: false,
          notes: `Pedido multi-vendedor (${Object.keys(groupedItems).length} proveedores)`
        }
      });

      let grandTotal = 0;
      let totalCommission = 0;
      const subOrders = [];

      for (const [wholesalerId, items] of Object.entries(groupedItems)) {
         // Validar si la provincia del vendedor está activa
         const provinceCheck = await checkProvinceActive(wholesalerId);
         if (!provinceCheck.active) {
            throw new Error(`Operación bloqueada: El mayorista pertenece a la provincia ${provinceCheck.provinceName}, la cual se encuentra desactivada temporalmente.`);
         }

         // 2. Obtener mayorista y validar envío
         const wholesaler = await tx.userProfile.findUnique({ where: { id: wholesalerId } });
         if (!wholesaler) throw new Error("Proveedor no encontrado");
         
         // Validación condicional del rol del comprador y vendedor
         if (session.user.role === 'MAYORISTA' && wholesaler.role !== 'FABRICA') {
           throw new Error(`Operación bloqueada: Como Mayorista, solo podés realizar pedidos directos a Fábricas registradas.`);
         }
         if (session.user.role === 'MINORISTA' && wholesaler.role !== 'MAYORISTA') {
           throw new Error(`Operación bloqueada: Como Minorista, solo podés realizar pedidos a Mayoristas.`);
         }

         if (validatedData.deliveryType === 'DOMICILIO' && !wholesaler.offersDelivery) {
           throw new Error(`${wholesaler.storeName} no ofrece reparto. Solo retiro en local.`);
         }

         let subtotal = 0;
         const orderItemsInput = [];

         for (const item of items) {
             if (item.isFlash && item.flashDealId) {
               const flashDeal = await tx.flashDeal.findUnique({
                 where: { id: item.flashDealId }
               });
               if (!flashDeal || flashDeal.stockLimit < item.quantity || !flashDeal.isActive) {
                 throw new Error(`Oferta relámpago agotada o sin stock suficiente.`);
               }
               
               const flashDealUpdateData: any = {
                 stockLimit: { decrement: item.quantity }
               };
               const hasVersion = (flashDeal as any).version !== undefined && (flashDeal as any).version !== null;
               if (hasVersion) {
                 flashDealUpdateData.version = { increment: 1 };
               }

               // Bloqueo optimista: decrementar y validar versión
               const result = await tx.flashDeal.updateMany({
                 where: {
                   id: item.flashDealId,
                   stockLimit: { gte: item.quantity },
                   ...(hasVersion ? { version: (flashDeal as any).version } : {})
                 },
                 data: flashDealUpdateData
               });
               if (result.count === 0) {
                 if (flashDeal.stockLimit < item.quantity) {
                   throw new Error(`Oferta relámpago agotada o sin stock suficiente.`);
                 }
                 throw new Error('STALE_VERSION');
               }
               
               const price = Number(flashDeal.promoPrice);
               subtotal += price * item.quantity;
               orderItemsInput.push({
                  productId: item.id,
                  quantity: item.quantity,
                  unitPrice: price
               });
             } else {
               const inv = await tx.inventory.findFirst({
                 where: { wholesalerId, productId: item.id },
                 include: { product: { select: { name: true } } }
               });
               if (!inv) {
                  throw new Error(`Producto no encontrado en inventario.`);
               }
               
               const invUpdateData: any = {
                 stockQty: { decrement: item.quantity }
               };
               const hasVersion = (inv as any).version !== undefined && (inv as any).version !== null;
               if (hasVersion) {
                 invUpdateData.version = { increment: 1 };
               }

               // Bloqueo optimista: decrementar stock atómicamente con chequeo de version
               const result = await tx.inventory.updateMany({
                 where: {
                   id: inv.id,
                   stockQty: { gte: item.quantity },
                   ...(hasVersion ? { version: (inv as any).version } : {})
                 },
                 data: invUpdateData
               });
               if (result.count === 0) {
                 if (inv.stockQty < item.quantity) {
                   throw new Error(`Sin stock suficiente para ${inv.product?.name || item.id}.`);
                 }
                 throw new Error('STALE_VERSION');
               }
               
               const price = Number(inv.wholesalePrice);
               subtotal += price * item.quantity;
               orderItemsInput.push({
                  productId: item.id,
                  quantity: item.quantity,
                  unitPrice: price
               });
             }
          }

         // 3. Logística y Envío por Zonas
         const retailer = await tx.userProfile.findUnique({ where: { id: retailerId }, select: { provinceId: true } });
         const shippingCost = (validatedData.deliveryType === 'DOMICILIO' && wholesaler.offersDelivery && retailer?.provinceId)
            ? await calculateShippingCost(wholesalerId, retailer.provinceId, subtotal)
            : 0;

         const totalWithShipping = subtotal + shippingCost;
         const commission = Number((totalWithShipping * PLATFORM_FEE).toFixed(2));

         // 4. Crear Sub-Orden
         const orderStatus = 'PENDING';

         const subOrder = await tx.order.create({
            data: {
               retailerId,
               wholesalerId,
               parentOrderId: parentOrder.id,
               isSubOrder: true,
               status: orderStatus,
               totalAmount: totalWithShipping,
               platformCpaFee: commission,
               deliveryType: validatedData.deliveryType,
               paymentMethod: validatedData.paymentMethod,
               items: { create: orderItemsInput }
            }
         });

         await tx.orderChat.create({
            data: { orderId: subOrder.id }
         });

         grandTotal += totalWithShipping;
         totalCommission += commission;
         subOrders.push({ id: subOrder.id, wholesalerId, total: totalWithShipping });
       }

      // 6. Actualizar Orden Padre con totales
      await tx.order.update({
        where: { id: parentOrder.id },
        data: {
          totalAmount: grandTotal,
          platformCpaFee: totalCommission
        }
      });

      return { parentOrderId: parentOrder.id, subOrders };
    }, {
      timeout: 60000
    })
  );

  // Registro de Auditoría (AuditLog)
  await logAction({
    userId: retailerId,
    userRole: session.user.role,
    action: 'CREATE_ORDER',
    resourceType: 'Order',
    resourceId: transactionResult.parentOrderId,
    metadata: { itemsCount: cartItems.length, grandTotal: transactionResult.subOrders.reduce((sum: number, o: any) => sum + o.total, 0) },
  });

  // 7. Eventos
  eventBus.emit(AppEvents.ORDER_CREATED, {
     orderId: transactionResult.parentOrderId,
     retailerId,
     total: transactionResult.subOrders.reduce((sum: number, o: any) => sum + o.total, 0),
     requestId
  });

  revalidatePath('/minorista/pedidos');
  return { success: true, orderId: transactionResult.parentOrderId, subOrderCount: transactionResult.subOrders.length };
}

export const submitOrder = withErrorHandling(submitOrderInternal, {
  actionName: 'submitOrder'
});

/**
 * P27: Validar ítems del carrito (Stock y Disponibilidad)
 */
export async function validateCartItems(items: CartPayload[]) {
  await requireAuth();
  try {
    const report: { id: string; name: string; issue: 'OUT_OF_STOCK' | 'INACTIVE' | 'PRICE_CHANGED' }[] = [];
    
    for (const item of items) {
      if (item.isFlash && item.flashDealId) {
        const deal = await prisma.flashDeal.findUnique({
          where: { id: item.flashDealId, expiresAt: { gte: new Date() } },
          include: { product: true }
        });
        if (!deal) {
          report.push({ id: item.id, name: item.id, issue: 'INACTIVE' });
        } else if (deal.stockLimit < item.quantity) {
          report.push({ id: item.id, name: deal.product.name, issue: 'OUT_OF_STOCK' });
        }
      } else {
        const inv = await prisma.inventory.findFirst({
          where: { productId: item.id, wholesalerId: item.wholesalerId },
          include: { product: true }
        });
        if (!inv || !inv.product.isActive) {
          report.push({ id: item.id, name: item.id, issue: 'INACTIVE' });
        } else if (inv.stockQty < item.quantity) {
          report.push({ id: item.id, name: inv.product.name, issue: 'OUT_OF_STOCK' });
        }
      }
    }
    
    return { success: true, report };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

async function createCheckoutInternal(data: unknown): Promise<{
  success: boolean;
  preferenceId?: string;
  initPoint?: string;
  orderId?: string;
  error?: string;
}> {
  const session = await requireAuth();
  if (!session || !session.user) {
    return { success: false, error: 'No autenticado' };
  }

  const input = validateInput(checkoutSingleOfferSchema, data);

  // 1. Verificar que la oferta existe y está activa
  const offer = await prisma.offer.findUnique({
    where: { id: input.offerId },
    include: { product: true, wholesaler: true },
  });

  if (!offer || !offer.isActive) {
    return { success: false, error: 'La oferta no está disponible o ha sido desactivada' };
  }

  // 2. Verificar stock
  if (offer.stockQty < input.quantity) {
    return { success: false, error: `Stock insuficiente. Disponible: ${offer.stockQty}` };
  }

  // 3. Calcular totales
  const isFlashDealActive = offer.flashDealEnabled && offer.flashDealPrice;
  const unitPrice = isFlashDealActive ? Number(offer.flashDealPrice) : Number(offer.wholesalePrice);
  const totalPrice = unitPrice * input.quantity;

  const shippingCost = input.deliveryType === 'DOMICILIO' && offer.wholesaler.offersDelivery
    ? Number(offer.wholesaler.deliveryCost || 0)
    : 0;

  const totalAmount = totalPrice + shippingCost;

  // 5% comisión para la plataforma (take rate)
  const platformCpaFee = Number((totalAmount * 0.05).toFixed(2));

  // 4. Crear la orden en PENDING_PAYMENT
  const order = await prisma.order.create({
    data: {
      retailerId: session.user.id,
      wholesalerId: offer.wholesalerId,
      offerId: offer.id,
      status: 'PENDING_PAYMENT',
      totalAmount,
      platformCpaFee,
      deliveryType: input.deliveryType,
      paymentMethod: 'TARJETA',
      paymentStatus: 'PENDING',
      notes: input.notes,
      deliveryCost: shippingCost,
      isSubOrder: false,
    },
  });

  // 5. Crear preferencia de pago en Mercado Pago
  if (!mpPreference) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[MercadoPago] MP_ACCESS_TOKEN no configurado. Simulando preferencia de pago.');
      
      await prisma.order.update({
        where: { id: order.id },
        data: { mpPreferenceId: `mock-pref-${order.id}` },
      });

      await logAction({
        userId: session.user.id,
        userRole: session.user.role,
        action: 'CREATE_ORDER',
        resourceType: 'Order',
        resourceId: order.id,
        metadata: { total: totalAmount, quantity: input.quantity, simulated: true },
      });

      return {
        success: true,
        preferenceId: `mock-pref-${order.id}`,
        initPoint: `/minorista/pedidos?status=success&simulated_order_id=${order.id}`,
        orderId: order.id,
      };
    }
    return { success: false, error: 'Pasarela de pago no configurada' };
  }

  const feeAmount = platformCpaFee;
  const sellerCollectorId = (offer.wholesaler as any).mpCollectorId || process.env.MP_SELLER_COLLECTOR_ID;
  const ownerCollectorId = process.env.MP_COLLECTOR_ID;

  const preferenceBody: any = {
    items: [
      {
        id: order.id,
        title: `${offer.product?.name || offer.productId} x${input.quantity}`,
        quantity: 1,
        unit_price: totalAmount,
        currency_id: 'ARS',
      },
    ],
    payer: {
      email: session.user.email || 'comprador@milocal.ar',
      name: (session.user as any).storeName || session.user.name,
    },
    back_urls: {
      success: `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/minorista/pedidos?status=success&order_id=${order.id}`,
      failure: `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/minorista/pedidos?status=failure&order_id=${order.id}`,
      pending: `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/minorista/pedidos?status=pending&order_id=${order.id}`,
    },
    auto_return: 'approved',
    notification_url: `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/api/webhooks/mercadopago`,
    external_reference: order.id,
  };

  if (feeAmount > 0 && ownerCollectorId) {
    preferenceBody.marketplace_fee = feeAmount;
    preferenceBody.marketplace_owner = ownerCollectorId;
    if (sellerCollectorId) {
      preferenceBody.seller = {
        collector_id: sellerCollectorId,
      };
    }
  }

  const preference = await mpPreference.create({
    body: preferenceBody
  });

  await prisma.order.update({
    where: { id: order.id },
    data: { mpPreferenceId: String(preference.id) },
  });

  await logAction({
    userId: session.user.id,
    userRole: session.user.role,
    action: 'CREATE_ORDER',
    resourceType: 'Order',
    resourceId: order.id,
    metadata: { total: totalAmount, quantity: input.quantity },
  });

  return {
    success: true,
    preferenceId: String(preference.id),
    initPoint: preference.init_point,
    orderId: order.id,
  };
}

export const createCheckout = withErrorHandling(createCheckoutInternal, {
  actionName: 'createCheckout'
});



