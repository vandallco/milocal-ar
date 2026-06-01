import { prisma } from "@/lib/dal/catalog";

/**
 * FIX-22c: Motor de Fidelización y Puntos
 * Gestiona el canje de puntos por crédito o descuentos.
 * Tasa: 100 puntos = $10 ARS (configurable)
 */

const POINTS_TO_ARS_RATE = 0.1; // 1 punto = $0.1 ARS -> 1000 puntos = $100 ARS

export async function getPointsBalance(userId: string) {
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { loyaltyPoints: true }
  });
  return user?.loyaltyPoints || 0;
}

export async function redeemPointsForCredit(userId: string, pointsToRedeem: number) {
  if (pointsToRedeem <= 0) throw new Error("Monto de puntos inválido");

  return await prisma.$transaction(async (tx) => {
    const user = await tx.userProfile.findUnique({
      where: { id: userId },
      select: { loyaltyPoints: true }
    });

    if (!user || user.loyaltyPoints < pointsToRedeem) {
      throw new Error("Puntos insuficientes");
    }

    const creditAmount = pointsToRedeem * POINTS_TO_ARS_RATE;

    // 1. Descontar puntos
    await tx.userProfile.update({
      where: { id: userId },
      data: { 
        loyaltyPoints: { decrement: pointsToRedeem }
      }
    });

    // 2. Acreditar en billetera virtual (Wallet)
    await tx.wallet.upsert({
      where: { wholesalerId: userId },
      update: { 
        balanceArg: { increment: creditAmount }
      },
      create: {
        wholesalerId: userId,
        balanceArg: creditAmount
      }
    });

    // 3. Registrar en el ledger
    await tx.pointsLedger.create({
      data: {
        userId,
        points: -pointsToRedeem,
        reason: 'REDEMPTION',
        // referenceId opcional
      }
    });

    return { success: true, creditAmount };
  });
}

export function calculatePointsForAmount(amount: number): number {
  // 10 puntos por cada $1.000 gastados
  return Math.floor(amount / 1000) * 10;
}

