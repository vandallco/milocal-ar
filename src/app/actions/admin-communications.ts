'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from '@/lib/auth-helpers';
import { createNotification } from "./notifications";
import { logger } from "@/lib/logger";

/**
 * FIX-33: Motor de Comunicación Masiva
 * Permite enviar notificaciones push y internas a grupos de usuarios (roles).
 */
export async function sendMassNotification(role: 'ALL' | 'MINORISTA' | 'MAYORISTA' | 'FABRICA', title: string, message: string, link?: string) {
  const session = await requireRole(['ADMIN']);

  try {
    const where = role === 'ALL' ? {} : { role };
    const users = await prisma.userProfile.findMany({
      where: { ...where, isActive: true },
      select: { id: true }
    });

    const notificationPromises = users.map(user => 
      createNotification({
        userId: user.id,
        type: 'SYSTEM',
        title,
        message,
        actionUrl: link
      })
    );

    await Promise.all(notificationPromises);

    logger.info(`[MASS-COMM] Comunicación enviada por ${session.user.id}`, { 
      role, 
      userCount: users.length,
      title 
    });

    return { success: true, count: users.length };
  } catch (error: any) {
    logger.error("[MASS-COMM-ERROR]", { error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Envío de mensaje directo vía chat (Placeholder para futura integración WhatsApp)
 */
export async function sendDirectSystemMessage(userId: string, content: string) {
  await requireRole(['ADMIN']);
  try {
    const recipientId = userId;
    // Implementación mínima: Notificación de alta prioridad
    await createNotification({
      userId: recipientId!,
      type: 'NEW_MESSAGE',
      title: 'Mensaje del Sistema',
      message: content
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

