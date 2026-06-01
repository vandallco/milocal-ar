import { eventBus, AppEvents } from '../event-bus';
import { logger } from '@/lib/logger';
import { invalidateCache } from '@/lib/redis';

/**
 * Product Event Handlers
 */

export function setupProductHandlers() {
  // 1. Handle Product Creation/Update
  const handleProductChange = async (data: any) => {
    try {
      logger.info(`[EventHandler] Processing product change`, { productId: data.productId, event: data.event });
      
      // Secondary effects:
      // a. Invalidate catalog caches
      if (data.categoryId) {
        await invalidateCache(`products_cat:${data.categoryId}*`);
      }
      await invalidateCache('catalog:*');
      
      logger.info('[EventHandler] Product side effects completed', { productId: data.productId });
    } catch (error: any) {
      logger.error('[EventHandler] Error in Product change handler', { error: error.message, productId: data.productId });
    }
  };

  eventBus.on(AppEvents.PRODUCT_CREATED, (data) => handleProductChange({ ...data, event: 'CREATED' }));
  eventBus.on(AppEvents.PRODUCT_UPDATED, (data) => handleProductChange({ ...data, event: 'UPDATED' }));
}

