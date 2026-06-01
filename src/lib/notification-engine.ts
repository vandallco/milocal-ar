import { createNotification } from "@/app/actions/notifications";
import { sendEmail } from "./email";
import { logger } from "@/lib/logger";

/**
 * FIX-20c: Envío de notificaciones prioritarias vía WhatsApp
 * En una implementación productiva, esto integraría con Twilio/Meta API.
 */
async function sendWhatsAppPriority(userId: string, message: string) {
  try {
    const { prisma } = await import("@/lib/dal/catalog");
    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { whatsappNumber: true, storeName: true }
    });

    if (user?.whatsappNumber) {
      const cleanNumber = user.whatsappNumber.replace(/\D/g, '');
      logger.info(`[WA-PRIORITY] Enviando a ${user.storeName} (${cleanNumber}): ${message}`);
      // Redirigir la notificación prioritaria a la cola con prioridad alta (1)
      const { sendWhatsAppText } = await import("@/lib/whatsapp");
      await sendWhatsAppText(user.whatsappNumber, message, 1);
    }
  } catch (error) {
    console.error("[WA-PRIORITY-ERROR]", error);
  }
}

export async function notifyOrderStatusChange(order: any, oldStatus: string, newStatus: string) {
  if (oldStatus === newStatus) return;

  let title = "";
  let message = "";
  let type: any = "ORDER_ACCEPTED";
  const targetUserId = order.retailerId; 

  if (newStatus === "ACCEPTED") {
    title = "¡Pedido Aceptado! 📦";
    message = `Tu pedido a ${order.wholesaler.storeName} ha sido aceptado y está en preparación.`;
    type = "ORDER_ACCEPTED";
  } else if (newStatus === "COMPLETADO") {
    title = "¡Pedido Completado! 🎉";
    message = `El pedido #${order.id.slice(0, 8)} de ${order.wholesaler.storeName} figura como completado.`;
    type = "ORDER_COMPLETADO";
  } else if (newStatus === "CANCELLED") {
    title = "Pedido Cancelado ❌";
    message = `Tu pedido a ${order.wholesaler.storeName} ha sido cancelado.`;
    type = "ORDER_CANCELLED";
  }

  if (title) {
    await createNotification({
      userId: targetUserId,
      type,
      title,
      message,
      actionUrl: "/minorista/pedidos",
      metadata: { orderId: order.id, wholesalerName: order.wholesaler.storeName }
    });

    // Notificación Prioritaria
    await sendWhatsAppPriority(targetUserId, `MiLocal.Ar: ${title} - ${message}`);
  }
}

export async function notifyNewOrder(order: any) {
  const title = "¡Nuevo Pedido Recibido! 📦";
  const message = `${order.retailer.storeName} ha realizado un nuevo pedido por $${Number(order.totalAmount).toLocaleString('es-AR')}.`;

  await createNotification({
    userId: order.wholesalerId,
    type: "ORDER_CREATED",
    title,
    message,
    actionUrl: "/mayorista/pedidos",
    metadata: { orderId: order.id, retailerName: order.retailer.storeName }
  });

  // Notificación Prioritaria
  await sendWhatsAppPriority(order.wholesalerId, `MiLocal.Ar: ${title} - ${message}`);

  const recipientEmail = order.wholesaler?.email;
  if (recipientEmail) {
    await sendEmail({
      to: recipientEmail,
      subject: title,
      html: `<p>${message}</p><br><a href="https://milocal.ar/mayorista/pedidos">Ver pedido</a>`,
    });
  }
}

export async function notifyNewMessage(orderId: string, senderId: string, content: string) {
  // Obtenemos los datos del pedido para saber a quién notificar
  const { prisma } = await import("@/lib/dal/catalog");
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { retailer: true, wholesaler: true }
  });

  if (!order) return;

  const isRetailerSender = senderId === order.retailerId;
  const targetUserId = isRetailerSender ? order.wholesalerId : order.retailerId;
  
  if (!targetUserId) return;

  const senderName = isRetailerSender 
    ? (order.retailer?.storeName || "Minorista") 
    : (order.wholesaler?.storeName || "Mayorista");

  await createNotification({
    userId: targetUserId,
    type: "NEW_MESSAGE",
    title: `Nuevo mensaje de ${senderName} �Y'�`,
    message: content.length > 60 ? content.substring(0, 57) + "..." : content,
    actionUrl: isRetailerSender ? "/mayorista/pedidos" : "/minorista/pedidos",
    metadata: { orderId, senderId }
  });

}

export async function notifyNewReview(reviewedId: string, reviewerName: string, rating: number) {
  await createNotification({
    userId: reviewedId,
    type: "NEW_REVIEW",
    title: "¡Nueva calificación recibida! ⭐",
    message: `${reviewerName} te ha calificado con ${rating} estrellas.`,
    actionUrl: "/shared/profile",
    metadata: { rating, reviewerName }
  });
}

/**
 * Notifica eventos de órdenes de fábrica (Fase 3)
 */
export async function notifyFactoryOrderEvent(
  factoryOrderId: string, 
  newStatus: string, 
  factoryId: string, 
  buyerId: string, 
  changedById: string
) {
  const { prisma } = await import("@/lib/dal/catalog");
  
  const statusMessages: Record<string, { type: string; title: string; message: string }> = {
    'ACCEPTED': { type: 'ORDER_ACCEPTED', title: 'Pedido Aceptado �Y��', message: 'La fábrica aceptó tu pedido.' },
    'IN_PRODUCTION': { type: 'ORDER_CREATED', title: 'En Producción �Y>�️', message: 'Tu pedido entró en producción.' },
    'SHIPPED': { type: 'ORDER_COMPLETADO', title: 'Pedido Despachado �Ys>', message: 'Tu pedido fue despachado desde la fábrica.' },
    'COMPLETADO': { type: 'ORDER_COMPLETADO', title: 'Pedido Entregado ño.', message: 'Tu pedido de fábrica fue completado.' },
    'CANCELLED': { type: 'ORDER_CANCELLED', title: 'Pedido Cancelado ÑO', message: 'El pedido de fábrica fue cancelado.' },
  };
  
  const config = statusMessages[newStatus];
  if (!config) return;
  
  const targetUserId = changedById === factoryId ? buyerId : factoryId;
  const roleName = targetUserId === buyerId ? 'MAYORISTA' : 'FABRICA';
  
  await createNotification({
    userId: targetUserId,
    type: config.type as any,
    title: config.title,
    message: `${config.message} (#${factoryOrderId.slice(0,8)})`,
    actionUrl: roleName === 'MAYORISTA' ? '/mayorista/fabrica' : '/fabrica',
    metadata: { factoryOrderId, newStatus }
  });
}

export async function notifyInvoiceGenerated(issuerId: string, receiverId: string, orderId: string, cae: string, isSimulated: boolean) {
  await createNotification({
    userId: issuerId,
    type: "SYSTEM",
    title: "Comprobante Fiscal Emitido ño.",
    message: `Se ha generado la factura para el pedido #${orderId.slice(0, 8)}. CAE: ${cae}. Modo: ${isSimulated ? 'Simulado' : 'Real'}`,
    actionUrl: "/mayorista/facturacion",
    metadata: { orderId, cae }
  });

  await createNotification({
    userId: receiverId,
    type: "SYSTEM",
    title: "Nueva Factura Disponible 📄",
    message: `Has recibido un nuevo comprobante del pedido #${orderId.slice(0, 8)}.`,
    actionUrl: "/minorista/facturas",
    metadata: { orderId }
  });
}

export async function notifyVerificationStatus(userId: string, status: string, notes?: string) {
  const isApproved = status === 'APPROVED';
  
  await createNotification({
    userId,
    type: isApproved ? "ORDER_ACCEPTED" : "ORDER_CANCELLED",
    title: isApproved ? "¡Cuenta Verificada! ño." : "Verificación Rechazada ÑO",
    message: isApproved 
      ? "Tu negocio ha sido validado con éxito. Ya puedes operar en la red." 
      : `No pudimos validar tu cuenta. Motivo: ${notes || 'Documentación insuficiente'}.`,
    actionUrl: "/shared/profile",
    metadata: { status, notes }
  });
}

