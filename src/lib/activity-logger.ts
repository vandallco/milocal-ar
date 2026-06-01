// src/lib/activity-logger.ts

import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';


type LogAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'REGISTER'
  | 'ORDER_CREATED'
  | 'ORDER_ACCEPTED'
  | 'ORDER_COMPLETADO'
  | 'ORDER_CANCELLED'
  | 'INVENTORY_UPDATED'
  | 'PRODUCT_PRICE_CHANGED'
  | 'COUPON_CREATED'
  | 'COUPON_USED'
  | 'PROFILE_UPDATED'
  | 'ROLE_CHANGED'
  | 'USER_DEACTIVATED'
  | 'USER_REACTIVATED'
  | 'FLASH_DEAL_CREATED'
  | 'FACTORY_ORDER_CREATED'
  | 'FACTORY_ORDER_STATUS_CHANGE'
  | 'INVOICE_GENERATED'
  | 'PAYMENT_RECEIVED'
  | 'DISPUTE_OPENED'
  | 'DISPUTE_RESOLVED'
  | 'REVIEW_SUBMITTED'
  | 'CSV_IMPORTED'
  | 'CSV_EXPORTED'
  | 'WALLET_TOPUP'
  | 'WALLET_WITHDRAWAL'
  | 'AI_CHAT_MESSAGE'
  | 'SYSTEM';

interface LogEntry {
  userId: string;
  userRole: string;
  action: LogAction | string;
  entity?: string;
  entityId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Sanitiza información sensible (PII) de los detalles del log.
 */
function sanitizeLogDetails(details?: Record<string, any>): Record<string, any> | undefined {
  if (!details) return undefined;
  
  const sensitiveKeys = ['password', 'token', 'secret', 'cvv', 'card', 'cbu', 'alias', 'whatsappNumber'];
  const sanitized = { ...details };

  Object.keys(sanitized).forEach(key => {
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some(sk => lowerKey.includes(sk))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeLogDetails(sanitized[key]);
    }
  });

  return sanitized;
}

/**
 * Registra una actividad en el log de forma NO BLOQUEANTE.
 */
export function logActivity(entry: LogEntry): void {
  const sanitizedDetails = sanitizeLogDetails(entry.details);

  prisma.activityLog
    .create({
      data: {
        userId: entry.userId,
        userRole: entry.userRole as any,
        action: entry.action,
        entity: entry.entity || null,
        entityId: entry.entityId || null,
        details: sanitizedDetails ? JSON.stringify(sanitizedDetails) : null,
        ipAddress: entry.ipAddress || null,
        userAgent: entry.userAgent || null,
      },
    })
    .catch((error) => {
      logger.error('[ActivityLog] Error registrando actividad:', error instanceof Error ? error.message : String(error));
    });
}

/**
 * Registra actividad desde una session de NextAuth (extrae userId, role automaticamente).
 */
export function logFromSession(
  session: any,
  action: LogAction | string,
  options?: {
    entity?: string;
    entityId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }
): void {
  const userId = session?.user?.id;
  const userRole = session?.user?.role;

  if (!userId || !userRole) return;

  logActivity({
    userId,
    userRole,
    action,
    entity: options?.entity,
    entityId: options?.entityId,
    details: options?.details,
    ipAddress: options?.ipAddress,
    userAgent: options?.userAgent,
  });
}

