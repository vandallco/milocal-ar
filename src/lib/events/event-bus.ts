import { EventEmitter } from 'events';
import { logger } from '@/lib/logger';

/**
 * MiLocal.Ar Event Bus (EDA)
 * Used to decouple side effects (notifications, cache invalidation, analytics)
 * from the core business logic in Server Actions.
 */

export enum AppEvents {
  ORDER_CREATED = 'order.created',
  ORDER_STATUS_CHANGED = 'order.status_changed',
  PRODUCT_CREATED = 'product.created',
  PRODUCT_UPDATED = 'product.updated',
  USER_REGISTERED = 'user.registered',
  VOICE_MESSAGE_RECEIVED = 'voice.received',
}

class AppEventBus extends EventEmitter {
  private static instance: AppEventBus;

  private constructor() {
    super();
    this.setupErrorHandling();
  }

  public static getInstance(): AppEventBus {
    if (!AppEventBus.instance) {
      AppEventBus.instance = new AppEventBus();
    }
    return AppEventBus.instance;
  }

  private setupErrorHandling() {
    this.on('error', (error) => {
      logger.error('CRITICAL: EventBus Error', { error: error.message, stack: error.stack });
    });
  }

  // Override emit to add logging
  public emit(event: string | symbol, ...args: any[]): boolean {
    logger.debug(`[EventBus] Emitting event: ${String(event)}`, { payload: args[0] });
    return super.emit(event, ...args);
  }
}

export const eventBus = AppEventBus.getInstance();
export default eventBus;

