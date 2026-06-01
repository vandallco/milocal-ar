// src/lib/whatsapp-templates.ts

import { sendWhatsAppText } from './whatsapp';
import { logger } from '@/lib/logger';


/**
 * Mapa de tipos de notificacion �?' template de WhatsApp.
 * 
 * IMPORTANTE: Los mensajes template requieren aprobacion previa en
 * Meta Business Manager. Mientras tanto, usamos sendWhatsAppText()
 * que funciona para usuarios que ya interactuaron en las ultimas 24h.
 * 
 * Para produccion: crear estos templates en Meta y cambiar a sendWhatsAppTemplate().
 */

type NotificationPayload = {
  orderId?: string;
  retailerName?: string;
  wholesalerName?: string;
  totalAmount?: number;
  status?: string;
  items?: string;
  rating?: number;
  message?: string;
  [key: string]: any;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

export async function sendWhatsAppNotification(
  to: string,
  type: string,
  payload: NotificationPayload
): Promise<void> {
  try {
    switch (type) {
      case 'ORDER_CREATED': {
        const text = [
          `�Y"� *Nuevo Pedido en MiLocal.Ar*`,
          ``,
          `Cliente: ${payload.retailerName || 'Minorista'}`,
          `Pedido: #${payload.orderId?.slice(0, 8)}`,
          `Monto: ${payload.totalAmount ? formatCurrency(payload.totalAmount) : 'N/A'}`,
          `${payload.items ? 'Productos: ' + payload.items : ''}`,
          ``,
          `Gestioná este pedido desde tu panel de MiLocal.Ar`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'ORDER_ACCEPTED': {
        const text = [
          `ño. *Pedido Aceptado*`,
          ``,
          `Tu pedido #${payload.orderId?.slice(0, 8)} fue aceptado por ${payload.wholesalerName || 'el mayorista'}.`,
          `Monto: ${payload.totalAmount ? formatCurrency(payload.totalAmount) : 'N/A'}`,
          ``,
          `El mayorista esta preparando tu pedido.`,
          `Podés contactarlo por WhatsApp desde MiLocal.Ar.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'ORDER_COMPLETADO': {
        const text = [
          `�YZ? *Pedido Entregado*`,
          ``,
          `Tu pedido #${payload.orderId?.slice(0, 8)} fue marcado como entregado.`,
          `Monto: ${payload.totalAmount ? formatCurrency(payload.totalAmount) : 'N/A'}`,
          ``,
          `Gracias por usar MiLocal.Ar! Dejanos tu calificacion.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'ORDER_CANCELLED': {
        const text = [
          `ÑO *Pedido Cancelado*`,
          ``,
          `Tu pedido #${payload.orderId?.slice(0, 8)} fue cancelado.`,
          `Motivo: ${payload.status || 'No especificado'}`,
          ``,
          `Si crees que es un error, contactanos.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'NEW_MESSAGE': {
        const text = [
          `�Y'� *Nuevo Mensaje*`,
          ``,
          `Tenes un nuevo mensaje en el chat del pedido #${payload.orderId?.slice(0, 8)}.`,
          payload.message ? `"${payload.message.slice(0, 100)}${payload.message.length > 100 ? '...' : ''}"` : '',
          ``,
          `Respondé desde MiLocal.Ar.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'NEW_REVIEW': {
        const stars = '⭐'.repeat(payload.rating || 5);
        const text = [
          `${stars} *Nueva Calificacion*`,
          ``,
          `${payload.retailerName || 'Un cliente'} te calificó con ${payload.rating}/5.`,
          ``,
          `Ver detalles en MiLocal.Ar.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      case 'PAYMENT_RECEIVED': {
        const text = [
          `�Y'� *Pago Recibido*`,
          ``,
          `Se registró un pago de ${payload.totalAmount ? formatCurrency(payload.totalAmount) : 'N/A'}.`,
          `Pedido: #${payload.orderId?.slice(0, 8)}`,
        ].join('\n');
        await sendWhatsAppText(to, text);
        break;
      }

      default: {
        // Para tipos no mapeados, enviar texto generico
        const text = [
          `�Y"" *Notificacion MiLocal.Ar*`,
          ``,
          payload.message || `Tenes una nueva notificacion en MiLocal.Ar.`,
        ].join('\n');
        await sendWhatsAppText(to, text);
      }
    }
  } catch (error: any) {
    // NO propagar errores de WhatsApp �?" las notificaciones in-app ya fueron creadas
    logger.error('[WhatsApp Bridge] Error enviando notificacion:', error);
  }
}

