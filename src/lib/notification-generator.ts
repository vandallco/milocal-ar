// src/lib/notification-generator.ts
// Automatizador de eventos de Notificaciones (In-App + Push Simuladas) para MiLocal.ar

import { prisma } from '@/lib/dal/catalog';
import { sendPushNotification } from './push-notifications';
import { NotificationType } from '@prisma/client';

export interface CreateNotificationOptions {
  actionUrl?: string;
  metadata?: any;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  icon?: string;
}

/**
 * Crea una notificación in-app (base de datos) y gatilla la notificación push (simulada)
 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  options?: CreateNotificationOptions
) {
  try {
    // 1. Guardar la notificación en la base de datos para la campana in-app
    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        actionUrl: options?.actionUrl || null,
        metadata: options?.metadata ?? undefined,
        priority: options?.priority || 'LOW',
        icon: options?.icon || 'Bell',
        sentVia: 'in_app',
      },
    });

    // 2. Disparar el envío de push notification en segundo plano (simulado en Fase 3)
    // No bloqueamos la ejecución principal, es fire-and-forget
    sendPushNotification(userId, title, message, {
      icon: options?.icon,
      data: {
        url: options?.actionUrl,
        type,
        ...options?.metadata,
      },
    }).catch((err) => console.error('Error al enviar push simulado:', err));

    return { success: true, notification };
  } catch (error: any) {
    console.error('Error al generar notificación:', error);
    return { success: false, error: error.message || error };
  }
}

/**
 * Notifica al mayorista cuando ingresa una nueva reserva
 */
export async function notifyNewOrder(orderId: string, wholesalerId: string, retailerStoreName: string, totalAmount: number) {
  const formattedTotal = totalAmount.toLocaleString('es-AR');
  const title = '🛒 Nueva reserva recibida';
  const message = `El comercio "${retailerStoreName}" ha reservado mercadería por un total de $${formattedTotal}.`;
  
  return createNotification(wholesalerId, 'ORDER_CREATED', title, message, {
    actionUrl: `/mayorista/pedidos?id=${orderId}`,
    priority: 'HIGH',
    icon: 'ShoppingBag',
    metadata: { orderId }
  });
}

/**
 * Notifica al kiosquero cuando el mayorista confirma su reserva
 */
export async function notifyOrderConfirmed(orderId: string, retailerId: string, wholesalerStoreName: string) {
  const title = 'ño. Reserva confirmada';
  const message = `El mayorista "${wholesalerStoreName}" confirmó tu reserva #${orderId.slice(0, 8).toUpperCase()}. Ya podés retirarla o coordinar el envío.`;
  
  return createNotification(retailerId, 'ORDER_ACCEPTED', title, message, {
    actionUrl: `/minorista/reservas?id=${orderId}`,
    priority: 'HIGH',
    icon: 'CheckCircle',
    metadata: { orderId }
  });
}

/**
 * Notifica al kiosquero cuando el pedido ha sido entregado
 */
export async function notifyOrderCompleted(orderId: string, retailerId: string, wholesalerStoreName: string) {
  const title = '?? Pedido completado';
  const message = `Tu reserva de "${wholesalerStoreName}" fue marcada como completada. �Gracias por confiar en MiLocal.ar!`;
  
  return createNotification(retailerId, 'ORDER_DELIVERED', title, message, {
    actionUrl: `/minorista/reservas`,
    priority: 'MEDIUM',
    icon: 'Package',
    metadata: { orderId }
  });
}

/**
 * Notifica a una de las partes si la reserva fue cancelada o rechazada
 */
export async function notifyOrderCancelled(orderId: string, targetUserId: string, cancelledByStoreName: string, reason?: string) {
  const title = 'ÑO Reserva cancelada';
  const message = `La reserva #${orderId.slice(0, 8).toUpperCase()} fue cancelada por "${cancelledByStoreName}"${reason ? `. Motivo: ${reason}` : ''}.`;
  
  return createNotification(targetUserId, 'ORDER_CANCELLED', title, message, {
    actionUrl: targetUserId.startsWith('demo-u') ? undefined : '/minorista/reservas',
    priority: 'HIGH',
    icon: 'XCircle',
    metadata: { orderId, reason }
  });
}

/**
 * Alerta de stock bajo para el inventario del mayorista
 */
export async function notifyLowStock(wholesalerId: string, productName: string, currentStock: number) {
  const title = '�s�️ Stock crítico detectado';
  const message = `Tu oferta de "${productName}" tiene solo ${currentStock} unidades de stock restante. Considera reponer stock.`;
  
  return createNotification(wholesalerId, 'stock_bajo', title, message, {
    actionUrl: '/mayorista/inventario',
    priority: 'MEDIUM',
    icon: 'AlertTriangle',
  });
}

/**
 * Alerta de saldo de créditos próximo a expirar o agotarse
 */
export async function notifyLowCredits(wholesalerId: string, currentCredits: number) {
  const title = '💳 Balance de créditos bajo';
  const message = `Te quedan únicamente ${currentCredits} créditos en tu billetera. Comprá más paquetes para evitar que tus ofertas se pausen en WhatsApp.`;
  
  return createNotification(wholesalerId, 'creditos_bajos', title, message, {
    actionUrl: '/mayorista/creditos',
    priority: 'HIGH',
    icon: 'CreditCard',
  });
}

/**
 * Notificación de aprobación de compra de créditos
 */
export async function notifyCreditsApproved(wholesalerId: string, creditsAdded: number) {
  const title = '�YZ? Créditos acreditados con éxito';
  const message = `Tu comprobante de transferencia fue aprobado. Se acreditaron ${creditsAdded} créditos en tu cuenta.`;
  
  return createNotification(wholesalerId, 'PAYMENT_RECEIVED', title, message, {
    actionUrl: '/mayorista/creditos',
    priority: 'HIGH',
    icon: 'Coins',
  });
}

