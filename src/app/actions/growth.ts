'use server';

import { prisma } from '@/lib/dal/catalog';
import { revalidatePath } from 'next/cache';
import { createNotification } from './notifications';
import { requireAuth, verifyOwnership } from '@/lib/auth-helpers';

import { randomUUID } from 'crypto';

/**
 * P19: Generar un código de referido único para un usuario
 */
export async function getOrCreateReferralCode(userId: string) {
  try {
    const session = await requireAuth();
    verifyOwnership(session, userId);

    let ref = await prisma.referralCode.findUnique({
      where: { userId }
    });

    if (!ref) {
      // Generar código tipo: REF-A1B2C3D4
      const namePart = "REF";
      const randomPart = randomUUID().split('-')[0].toUpperCase();
      const code = `${namePart}-${randomPart}`;

      ref = await prisma.referralCode.create({
        data: { userId, code }
      });
    }

    return { success: true, code: ref.code };
  } catch (error: any) {
    return { success: false, error: 'Error al gestionar código de referido' };
  }
}

/**
 * P19: Procesar el uso de un código de referido durante el registro
 */
export async function registerReferral(newUserId: string, codeStr: string) {
  try {
    const refCode = await prisma.referralCode.findUnique({
      where: { code: codeStr }
    });

    if (!refCode) return { success: false, error: 'Código de referido inválido' };

    // Evitar auto-referidos
    if (refCode.userId === newUserId) return { success: false, error: 'No puedes referirte a ti mismo' };

    // FIX-10: Evitar doble-pago (chequear si el usuario ya fue referido)
    const existingReferral = await prisma.referral.findUnique({
      where: { referredId: newUserId }
    });
    if (existingReferral) return { success: false, error: 'El usuario ya ha sido referido anteriormente' };

    // Ejecutar atómicamente para asegurar que ambos (referente y referido) reciban sus puntos
    await prisma.$transaction(async (tx) => {
      // 1. Crear el registro de referido
      await tx.referral.create({
        data: {
          referrerCode: codeStr,
          referredId: newUserId,
          status: 'COMPLETED',
          rewardType: 'POINTS',
          rewardValue: 50 // 50 puntos de bienvenida por referido
        }
      });

      // 2. Otorgar puntos al referente
      await tx.userProfile.update({
        where: { id: refCode.userId },
        data: { loyaltyPoints: { increment: 50 } }
      });

      // 3. Otorgar puntos al referido
      await tx.userProfile.update({
        where: { id: newUserId },
        data: { loyaltyPoints: { increment: 50 } }
      });

      // 4. Registrar en el ledger (FIX-11)
      await tx.pointsLedger.createMany({
        data: [
          { userId: refCode.userId, points: 50, reason: 'REFERRAL_REWARD', status: 'ACTIVE' },
          { userId: newUserId, points: 50, reason: 'WELCOME_REFERRAL', status: 'ACTIVE' }
        ]
      });
    });

    // Notificar fuera de la transacción para no bloquear el hilo de DB
    await createNotification({
      userId: refCode.userId,
      type: 'SYSTEM',
      title: 'ðŸŽ ¡Recompensa por Referido!',
      message: 'Un nuevo usuario se ha unido gracias a tu código. Ganaste 50 puntos.',
      actionUrl: '/shared/profile'
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'Error procesando el referido' };
  }
}

/**
 * P20: Otorgar puntos por hitos (Gamificación)
 */
export async function awardMilestonePoints(userId: string, milestone: 'FIRST_ORDER' | 'PROFILE_COMPLETED' | 'TEN_ORDERS') {
  try {
    const rewards = {
      'FIRST_ORDER': { points: 100, message: '¡Felicidades por tu primera compra! Has ganado 100 puntos extra.' },
      'PROFILE_COMPLETED': { points: 50, message: '¡Perfil completo! Has ganado 50 puntos.' },
      'TEN_ORDERS': { points: 500, message: '¡Cliente estrella! 10 pedidos completados. Bono de 500 puntos.' }
    };

    const reward = rewards[milestone];

    // Ejecutar en transacción para evitar Race Conditions
    await prisma.$transaction(async (tx) => {
      const user = await tx.userProfile.findUnique({
        where: { id: userId },
        select: { metadata: true }
      });

      if (!user) throw new Error('Usuario no encontrado');

      // Verificar si el hito ya existe en metadata
      const metadata = (user.metadata as any) || {};
      const milestones = metadata.milestones || [];

      if (milestones.includes(milestone)) {
        return; // Ya otorgado
      }

      // Actualizar puntos y marcar hito como completado
      await tx.userProfile.update({
        where: { id: userId },
        data: { 
          loyaltyPoints: { increment: reward.points },
          metadata: {
            ...metadata,
            milestones: [...milestones, milestone]
          }
        }
      });

      // Registrar en el ledger (FIX-11)
      await tx.pointsLedger.create({
        data: {
          userId,
          points: reward.points,
          reason: `MILESTONE_${milestone}`,
          status: 'ACTIVE'
        }
      });

      await createNotification({
        userId,
        type: 'SYSTEM',
        title: 'ðŸ�?� Logro Desbloqueado',
        message: reward.message,
        actionUrl: '/shared/profile'
      });
    });

    revalidatePath('/shared/profile');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'Error al otorgar puntos por hito' };
  }
}

