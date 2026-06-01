'use server';

import { prisma } from '@/lib/dal/catalog';
import { revalidatePath } from 'next/cache';
import { NotificationType } from '@prisma/client';
import { requireAuth } from '@/lib/auth-helpers';
import { sendWhatsAppMessage } from "@/lib/whatsapp";

async function getCurrentUserId() {
  const session = await requireAuth();
  return session.user.id;
}

export async function createNotification(data: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  metadata?: any;
}) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        actionUrl: data.actionUrl,
        actionLabel: data.actionLabel,
        priority: data.priority || 'MEDIUM',
        metadata: data.metadata || {}
      }
    });

    revalidatePath(`/notificaciones`);
    return { success: true, notification };
  } catch (error: any) {
    return { success: false, error: 'No se pudo crear la notificación' };
  }
}

export async function getUserNotifications(limit: number = 20) {
  const userId = await getCurrentUserId();
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
    return { success: true, notifications };
  } catch (error: any) {
    return { success: false, error: 'Error al obtener notificaciones', notifications: [] };
  }
}

export async function markAsRead(id: string) {
  const userId = await getCurrentUserId();
  try {
    await prisma.notification.update({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar la notificación' };
  }
}

export async function markAllAsRead() {
  const userId = await getCurrentUserId();
  try {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'Error al marcar todas como leídas' };
  }
}

export async function getUnreadCount() {
  const userId = await getCurrentUserId();
  return await prisma.notification.count({
    where: { userId, isRead: false }
  });
}

export async function deleteNotification(id: string) {
  const userId = await getCurrentUserId();
  try {
    await prisma.notification.delete({
      where: { id, userId }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'Error al eliminar la notificación' };
  }
}

export async function updateNotificationPreferences(preferences: {
  wa_enabled: boolean;
  wa_frequency: 'DAILY' | 'TWICE_WEEKLY' | 'WEEKLY' | 'NEVER';
  wa_categories: string[];
  wa_types: ('FLASH' | 'NEW_PRODUCTS' | 'PRICE_DROP')[];
}) {
  const userId = await getCurrentUserId();
  try {
    const user = await prisma.userProfile.findUnique({ where: { id: userId } });
    const currentMetadata = (user?.metadata as Record<string, any>) || {};
    
    await prisma.userProfile.update({
      where: { id: userId },
      data: {
        metadata: {
          ...currentMetadata,
          notifications: preferences
        }
      }
    });

    revalidatePath('/shared/profile');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudieron actualizar las preferencias detalladas' };
  }
}

/**
 * Escaner de Billeteras: Notifica a usuarios con saldo bajo.
 */
export async function checkWalletsAndNotify() {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'LOW_BALANCE_THRESHOLD' } });
    const threshold = parseInt(config?.value || '5000');

    const usersWithLowBalance = await prisma.userProfile.findMany({
      where: {
        role: { in: ['MAYORISTA', 'FABRICA'] },
        wallet: { balanceArg: { lt: threshold } }
      },
      include: { wallet: true }
    });

    for (const user of usersWithLowBalance) {
      await createNotification({
        userId: user.id,
        type: 'SYSTEM' as any,
        title: 'âš ï¸ SALDO BAJO',
        message: `Tu saldo actual es de $${user.wallet?.balanceArg}. Por favor recarga para mantener tu visibilidad activa.`,
        priority: 'HIGH',
        actionLabel: 'RECARGAR',
        actionUrl: '/shared/wallet'
      });
      
      // ENV�fO REAL WHATSAPP
      if (user.whatsappNumber) {
        await sendWhatsAppMessage(
          user.whatsappNumber, 
          'saldo_bajo', 
          'es_AR',
          [{
            type: 'body',
            parameters: [
              { type: 'text', text: user.storeName },
              { type: 'text', text: user.wallet?.balanceArg?.toString() || '0' }
            ]
          }]
        );
      }
    }

    return { success: true, count: usersWithLowBalance.length };
  } catch (error: any) {
    return { success: false, error: 'Error en el escaneo' };
  }
}

