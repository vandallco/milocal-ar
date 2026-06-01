import { eventBus, AppEvents } from '../event-bus';
import { logger } from '@/lib/logger';
import { notifyNewOrder, notifyOrderStatusChange } from '@/lib/notification-engine';
import { prisma } from '@/lib/dal/catalog';

/**
 * Order Event Handlers
 */

export function setupOrderHandlers() {
  // 1. Handle Order Creation
  eventBus.on(AppEvents.ORDER_CREATED, async (data) => {
    try {
      logger.info('[EventHandler] Processing ORDER_CREATED', { orderId: data.orderId });
      
      const order = await prisma.order.findUnique({
        where: { id: data.orderId },
        include: { wholesaler: true, retailer: true }
      });

      if (order) {
        // Secondary effects:
        // a. Notify wholesaler
        await notifyNewOrder(order);
      }
      
      logger.info('[EventHandler] ORDER_CREATED side effects completed', { orderId: data.orderId });
    } catch (error: any) {
      logger.error('[EventHandler] Error in ORDER_CREATED handler', { error: error.message, orderId: data.orderId });
    }
  });

  // 2. Handle Order Status Change
  eventBus.on(AppEvents.ORDER_STATUS_CHANGED, async (data) => {
    try {
      logger.info('[EventHandler] Processing ORDER_STATUS_CHANGED', { orderId: data.orderId, newStatus: data.status });
      
      const order = await prisma.order.findUnique({
        where: { id: data.orderId },
        include: { wholesaler: true, retailer: true }
      });

      if (order) {
        // Secondary effects:
        // a. Notify retailer/wholesaler
        await notifyOrderStatusChange(order, 'UNKNOWN', data.status);
      }
      
      logger.info('[EventHandler] ORDER_STATUS_CHANGED side effects completed', { orderId: data.orderId });
    } catch (error: any) {
      logger.error('[EventHandler] Error in ORDER_STATUS_CHANGED handler', { error: error.message, orderId: data.orderId });
    }
  });
}

