import { prisma } from "@/lib/dal/catalog";
import { logger } from "@/lib/logger";

/**
 * FIX-23c: Motor de Crecimiento y Recompensas (Referidos)
 * Gestiona la asignación de puntos por invitaciones exitosas.
 */

const REFERRAL_REWARD_POINTS = 500;

export async function processReferralReward(buyerId: string, txClient?: any) {
  try {
    const db = txClient || prisma;
    const buyer = await db.userProfile.findUnique({
      where: { id: buyerId },
      select: { referredById: true }
    });

    // 1. Validar si tiene un referente
    if (!buyer?.referredById) return { success: false, reason: "No referrer" };
    
    // 2. Validar si es realmente su primera compra completada
    const completedOrders = await db.order.count({
      where: { 
        retailerId: buyerId, 
        status: 'COMPLETADO' 
      }
    });

    if (completedOrders > 1) {
      return { success: false, reason: "Not first order completed" };
    }

    const referrerId = buyer.referredById;

    const runRewards = async (tx: any) => {
      // 3. Otorgar puntos al referente
      await tx.userProfile.update({
        where: { id: referrerId },
        data: { loyaltyPoints: { increment: REFERRAL_REWARD_POINTS } }
      });

      await tx.pointsLedger.create({
        data: {
          userId: referrerId,
          points: REFERRAL_REWARD_POINTS,
          reason: 'REFERRAL',
          referenceId: buyerId
        }
      });

      // 4. Otorgar puntos al referido (bienvenida)
      await tx.userProfile.update({
        where: { id: buyerId },
        data: { loyaltyPoints: { increment: REFERRAL_REWARD_POINTS } }
      });

      await tx.pointsLedger.create({
        data: {
          userId: buyerId,
          points: REFERRAL_REWARD_POINTS,
          reason: 'REFERRAL_WELCOME',
          referenceId: referrerId
        }
      });
    };

    if (txClient) {
      await runRewards(txClient);
    } else {
      await prisma.$transaction(runRewards);
    }

    logger.info(`[GROWTH] Recompensa de referidos procesada: ${referrerId} -> ${buyerId}`);
    return { success: true };

  } catch (error: any) {
    logger.error("[GROWTH-ERROR] Error procesando recompensa de referido", { buyerId, error: error.message });
    return { success: false, error: error.message };
  }
}

