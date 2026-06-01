import { eventBus, AppEvents } from '../event-bus';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/dal/catalog';

/**
 * Notification & User Event Handlers
 */

export function setupNotificationHandlers() {
  // 1. Handle Order Status Changes (Notify User)
  eventBus.on(AppEvents.ORDER_STATUS_CHANGED, async (data: any) => {
    try {
      logger.info(`[NotificationHandler] Processing status change for order ${data.orderId}`, { newStatus: data.status });
      
      // In a real app, this would send a push notification or email
      await prisma.notification.create({
        data: {
          userId: data.userId,
          title: 'Actualización de Pedido',
          message: `Tu pedido #${data.orderId.substring(0, 8)} ha cambiado a estado: ${data.status}`,
          type: 'SYSTEM'
        }
      });
      
    } catch (error: any) {
      logger.error('[NotificationHandler] Error in ORDER_STATUS_CHANGED listener', { error: error.message });
    }
  });

  // 2. Handle User Registration
  eventBus.on(AppEvents.USER_REGISTERED, async (data: any) => {
    try {
      logger.info(`[NotificationHandler] New user registered: ${data.userId}`, { role: data.role });
      
      await prisma.notification.create({
        data: {
          userId: data.userId,
          title: '¡Bienvenido a MiLocal.Ar!',
          message: 'Gracias por registrarte. Ya podés empezar a operar en la plataforma.',
          type: 'SYSTEM'
        }
      });
    } catch (error: any) {
      logger.error('[NotificationHandler] Error in USER_REGISTERED listener', { error: error.message });
    }
  });

  // 3. Handle Voice Messages
  eventBus.on(AppEvents.VOICE_MESSAGE_RECEIVED, async (data: any) => {
    try {
      logger.info(`[NotificationHandler] Voice message received from ${data.userId}`, { duration: data.duration });
      // Logic for AI transcription or alerting would go here
    } catch (error: any) {
      logger.error('[NotificationHandler] Error in VOICE_MESSAGE_RECEIVED listener', { error: error.message });
    }
  });
}

