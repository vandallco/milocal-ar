// src/lib/credits.ts
import { prisma } from '@/lib/dal/catalog';
import { Role } from '@prisma/client';
import { cachedQuery, cacheKey, CACHE_TTL, invalidateOnMutation } from '@/lib/cache-strategy';

/**
 * Obtiene el saldo actual de créditos de un usuario.
 */
export async function getBalance(userId: string): Promise<number> {
  return cachedQuery(
    cacheKey('credits', userId),
    CACHE_TTL.CREDIT_BALANCE,
    async () => {
      const lastTx = await prisma.creditTransaction.findFirst({
        where: { userId },
        orderBy: { id: 'desc' },
      });
      return lastTx ? lastTx.balanceAfter : 0;
    }
  );
}

/**
 * Verifica si un usuario tiene una cantidad mínima de créditos.
 */
export async function hasCredits(userId: string, amount: number): Promise<boolean> {
  const balance = await getBalance(userId);
  return balance >= amount;
}

/**
 * Otorga créditos a un usuario.
 */
export async function grantCredits(
  userId: string,
  amount: number,
  type: 'purchase' | 'admin_grant' | 'welcome_bonus' | 'daily_cap_refund',
  description: string,
  grantedBy?: string
) {
  return await prisma.$transaction(async (tx) => {
    // 1. Verificar que el usuario existe
    const user = await tx.userProfile.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new Error('Usuario no encontrado para otorgar créditos.');
    }

    // 2. Obtener saldo actual
    const lastTx = await tx.creditTransaction.findFirst({
      where: { userId },
      orderBy: { id: 'desc' },
    });
    const currentBalance = lastTx ? lastTx.balanceAfter : 0;
    const newBalance = currentBalance + amount;

    // 3. Crear transacción
    const newTx = await tx.creditTransaction.create({
      data: {
        userId,
        amount,
        balanceAfter: newBalance,
        type,
        description,
        metadata: grantedBy ? { grantedBy } : undefined,
      },
    });

    // 4. Crear notificación de créditos recibidos
    await tx.notification.create({
      data: {
        userId,
        type: 'PAYMENT_RECEIVED',
        title: '�YZ? Créditos Recibidos',
        message: `Se te han acreditado ${amount} créditos por: ${description}. Tu nuevo saldo es de ${newBalance} créditos.`,
        priority: 'MEDIUM',
      },
    });

    invalidateOnMutation('credits', userId);

    return { success: true, newBalance, transactionId: newTx.id };
  });
}

function getNextMidnight(): Date {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
}

/**
 * Consume créditos de un mayorista en una transacción atómica con row-level locking.
 */
export async function consumeCreditsAtomic(
  userId: string,
  amount: number,
  reason: string,
  ruleId: number | null,
  metadata?: any
): Promise<{ success: boolean; newBalance: number; queued: boolean; dailySpent?: number; transactionId?: any; processAt?: Date }> {
  return await prisma.$transaction(async (tx) => {
    // 1. Verificar que el usuario existe y es mayorista
    const user = await tx.userProfile.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user || user.role !== Role.MAYORISTA) {
      throw new Error('Solo los mayoristas pueden consumir créditos.');
    }

    // 2. Lock the latest balance row using SELECT FOR UPDATE
    let currentBalance = 0;
    if (typeof tx.$queryRaw === 'function') {
      const lastTx = await tx.$queryRaw<Array<{ balanceAfter: number }>>`
        SELECT "balanceAfter" FROM "credit_transactions"
        WHERE "userId" = ${userId}
        ORDER BY id DESC LIMIT 1 FOR UPDATE
      `;
      currentBalance = Number(lastTx[0]?.balanceAfter ?? 0);
    } else {
      // Fallback para testing con mocks de Prisma
      const lastTx = await tx.creditTransaction.findFirst({
        where: { userId },
        orderBy: { id: 'desc' },
      });
      currentBalance = lastTx ? lastTx.balanceAfter : 0;
    }

    // 3. Calcular consumo diario de hoy (desde las 00:00)
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayConsumptions = await tx.creditTransaction.findMany({
      where: {
        userId,
        type: 'consumption',
        createdAt: { gte: startOfToday },
      },
      select: { amount: true },
    });

    const dailySpent = todayConsumptions.reduce((sum, item) => sum + Math.abs(item.amount), 0);
    const dailyCap = 50;

    // 4. Si supera el tope diario
    if (dailySpent + amount > dailyCap) {
      const tomorrow = getNextMidnight();

      await tx.offerQueue.create({
        data: {
          offerId: metadata?.offerId || '',
          userId,
          credits: amount,
          reason,
          status: 'pending',
          processAt: tomorrow,
        },
      });

      return {
        success: true,
        newBalance: currentBalance,
        queued: true,
        processAt: tomorrow,
      };
    }

    // 5. Verificar saldo disponible
    if (currentBalance < amount) {
      throw new Error(`Saldo insuficiente. Necesitás ${amount} créditos (Saldo actual: ${currentBalance}).`);
    }

    const newBalance = currentBalance - amount;

    // 6. Crear transacción de consumo
    const newTx = await tx.creditTransaction.create({
      data: {
        userId,
        ruleId,
        amount: -amount,
        balanceAfter: newBalance,
        type: 'consumption',
        description: reason,
        metadata: metadata ? (typeof metadata === 'string' ? metadata : JSON.stringify(metadata)) : undefined,
      },
    });

    // 7. Notificaciones según el saldo y gasto diario
    if (newBalance === 0) {
      await tx.notification.create({
        data: {
          userId,
          type: 'SYSTEM',
          title: '�s�️ Te quedaste sin créditos',
          message: 'Tu saldo de créditos ha llegado a 0. Comprá más créditos para seguir publicando tus ofertas en WhatsApp.',
          priority: 'HIGH',
        },
      });
    }

    const newDailySpent = dailySpent + amount;
    if (newDailySpent >= 40 && dailySpent < 40) {
      await tx.notification.create({
        data: {
          userId,
          type: 'SYSTEM',
          title: '�s� Consumo diario elevado',
          message: `Has consumido ${newDailySpent} créditos de tu límite diario de ${dailyCap} créditos hoy.`,
          priority: 'MEDIUM',
        },
      });
    }

    invalidateOnMutation('credits', userId);

    return {
      success: true,
      newBalance,
      dailySpent: newDailySpent,
      queued: false,
      transactionId: newTx.id,
    };
  });
}

/**
 * Consume créditos de un mayorista basándose en una regla.
 * Mantiene compatibilidad con la firma original pero delega en consumeCreditsAtomic.
 */
export async function consumeCredits(
  userId: string,
  ruleActionOrAmount: string | number,
  metadataOrReason?: any,
  extra?: any
) {
  let amount: number;
  let reason: string;
  let ruleId: number | null = null;
  let metadata: any = null;

  if (typeof ruleActionOrAmount === 'number') {
    amount = ruleActionOrAmount;
    reason = typeof metadataOrReason === 'string' ? metadataOrReason : 'Consumo de créditos';
    metadata = extra;
  } else {
    const rule = await prisma.creditRule.findUnique({
      where: { action: ruleActionOrAmount },
    });
    if (!rule || !rule.active) {
      throw new Error(`Regla de créditos '${ruleActionOrAmount}' no encontrada o inactiva.`);
    }
    amount = rule.costCredits;
    reason = rule.description;
    ruleId = rule.id;
    metadata = metadataOrReason;
  }

  return await consumeCreditsAtomic(userId, amount, reason, ruleId, metadata);
}

