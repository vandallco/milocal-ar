import { prisma } from '@/lib/dal/catalog';
import { headers } from 'next/headers';

type AuditAction =
  | 'CREATE_OFFER' | 'UPDATE_OFFER' | 'CANCEL_OFFER' | 'PAUSE_OFFER'
  | 'UPDATE_STOCK' | 'BULK_UPDATE_STOCK'
  | 'CREATE_ORDER' | 'CANCEL_ORDER' | 'CONFIRM_ORDER'
  | 'LOGIN' | 'LOGOUT' | 'REGISTER'
  | 'UPDATE_PROFILE' | 'UPDATE_BUSINESS_INFO'
  | 'PAYMENT_RECEIVED' | 'PAYMENT_FAILED'
  | 'WEBHOOK_RECEIVED';

interface AuditParams {
  userId?: string;
  userRole?: string;
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}

export async function logAction(params: AuditParams) {
  try {
    const headersList = await headers();
    const ip = headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'unknown';
    const userAgent = headersList.get('user-agent') || 'unknown';

    if (prisma.auditLog) {
      await prisma.auditLog.create({
        data: {
          userId: params.userId || null,
          userRole: params.userRole || null,
          action: params.action,
          resourceType: params.resourceType || null,
          resourceId: params.resourceId || null,
          ip: ip.split(',')[0].trim(), // primer IP si hay múltiples
          userAgent: userAgent.substring(0, 500), // truncar si es muy largo
          metadata: params.metadata ? (params.metadata as any) : undefined,
        },
      });
    }
  } catch (error) {
    // El audit log NO debe romper la operación principal
    console.error('[AUDIT_LOG_ERROR]', error);
  }
}

