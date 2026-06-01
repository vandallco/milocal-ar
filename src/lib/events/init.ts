import { setupOrderHandlers } from './handlers/order-handlers';
import { setupProductHandlers } from './handlers/product-handlers';
import { setupNotificationHandlers } from './handlers/notification-handlers';
import { logger } from '@/lib/logger';

/**
 * Initialize all Event Bus handlers
 */
let initialized = false;

export function initEventBus() {
  if (initialized) return;

  logger.info('[EventBus] Initializing all handlers...');
  
  setupOrderHandlers();
  setupProductHandlers();
  setupNotificationHandlers();
  
  initialized = true;
  logger.info('[EventBus] All handlers initialized successfully.');
}

