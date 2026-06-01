// src/app/actions/offers/create.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { consumeCredits, getBalance } from '@/lib/credits';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { checkRateLimit, offersCreateLimit } from '@/lib/ratelimit';
import { createOfferSchema } from '@/lib/validations/offer.schema';
import { validateInput } from '@/lib/validations/validate';
import { logAction } from '@/lib/audit';
import { withErrorHandling } from '@/lib/server-action-wrapper';
import { withRetry } from '@/lib/retry';

async function ensureRulesExist() {
  const rules = [
    { action: 'whatsapp_appearance', costCredits: 3, description: 'Publicación en WhatsApp' },
    { action: 'featured_top3', costCredits: 5, description: 'Top 3 Destacado' },
    { action: 'flash_deal', costCredits: 5, description: 'Oferta Relámpago (Flash Deal)' },
    { action: 'broadcast', costCredits: 15, description: 'Envío Masivo (Broadcast)' },
  ];
  for (const rule of rules) {
    await prisma.creditRule.upsert({
      where: { action: rule.action },
      update: {},
      create: {
        action: rule.action,
        costCredits: rule.costCredits,
        description: rule.description,
        active: true,
      }
    });
  }
}

async function getCurrentBalanceInTx(tx: any, userId: string): Promise<number> {
  if (typeof tx.$queryRaw === 'function') {
    const lastTx = await tx.$queryRaw<Array<{ balanceAfter: number }>>`
      SELECT "balanceAfter" FROM "credit_transactions"
      WHERE "userId" = ${userId}
      ORDER BY id DESC LIMIT 1 FOR UPDATE
    `;
    return Number(lastTx[0]?.balanceAfter ?? 0);
  } else {
    const lastTx = await tx.creditTransaction.findFirst({
      where: { userId },
      orderBy: { id: 'desc' },
    });
    return lastTx ? lastTx.balanceAfter : 0;
  }
}

async function consumeCreditsInTx(
  tx: any,
  userId: string,
  amount: number,
  reason: string,
  ruleId: number | null,
  offerId: string
): Promise<{ queued: boolean }> {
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

  const dailySpent = todayConsumptions.reduce((sum: number, item: any) => sum + Math.abs(item.amount), 0);
  const dailyCap = 50;

  if (dailySpent + amount > dailyCap) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    await tx.offerQueue.create({
      data: {
        offerId,
        userId,
        action: ruleId ? `rule_${ruleId}` : 'manual',
        credits: amount,
        reason,
        status: 'pending',
        processAt: tomorrow,
      },
    });

    return { queued: true };
  }

  const currentBalance = await getCurrentBalanceInTx(tx, userId);
  if (currentBalance < amount) {
    throw new Error(`Saldo insuficiente. Necesitás ${amount} créditos (Saldo actual: ${currentBalance}).`);
  }

  const newBalance = currentBalance - amount;

  await tx.creditTransaction.create({
    data: {
      userId,
      ruleId,
      amount: -amount,
      balanceAfter: newBalance,
      type: 'consumption',
      description: reason,
      metadata: JSON.stringify({ offerId }),
    },
  });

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

  return { queued: false };
}

async function createOfferInternal(rawData: z.infer<typeof createOfferSchema>) {
  const session = await requireRole('MAYORISTA');
  const wholesalerId = session.user.id;

  // Aplicar rate limiting
  const rateCheck = await checkRateLimit(wholesalerId, offersCreateLimit);
  if (!rateCheck.success) {
    return { success: false, error: rateCheck.error };
  }

  // Asegurar que las reglas de créditos existan
  await ensureRulesExist();

  const data = validateInput(createOfferSchema, rawData);

  // Envolver todo el flujo en una única transacción Prisma con reintentos automáticos (Exponential Backoff)
  const result = await withRetry(() => 
    prisma.$transaction(async (tx) => {
      // 1. Obtener datos del mayorista
      const wholesaler = await tx.userProfile.findUnique({
        where: { id: wholesalerId },
        select: { cityId: true, latitude: true, longitude: true, provinceId: true },
      });

      if (!wholesaler) {
        throw new Error('Perfil de mayorista no encontrado.');
      }

      const originLat = wholesaler.latitude || -24.7829;
      const originLng = wholesaler.longitude || -65.4232;

      // 2. Resolver producto nuevo si aplica
      let finalProductId = data.productId;
      if (data.productId === 'new') {
        if (!data.productName || !data.categoryId) {
          throw new Error('Nombre del producto y categoría obligatorios para crear un producto nuevo.');
        }
        
        const sku = `sku_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const newProduct = await tx.masterProduct.create({
          data: {
            sku,
            name: data.productName,
            brand: 'Genérica',
            categoryId: data.categoryId,
            minimumOrderQty: data.minQuantity,
            suggestedRetailPrice: data.pricePerUnit * 1.3,
            allowedRoles: [Role.MINORISTA],
          },
        });
        finalProductId = newProduct.id;
      }

      // 3. Validaciones anti-saturación
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      if (data.flashDealEnabled) {
        const activeFlashCount = await tx.offer.count({
          where: {
            wholesalerId,
            flashDealEnabled: true,
            isActive: true,
            createdAt: { gte: startOfToday },
          },
        });
        if (activeFlashCount >= 4) {
          throw new Error('Has alcanzado el límite de 4 Flash Deals activas por día.');
        }
        if (!data.flashDealPrice || data.flashDealPrice >= data.pricePerUnit) {
          throw new Error('El precio de la oferta flash debe ser menor al precio normal.');
        }
      }

      if (data.channels.includes('whatsapp')) {
        const whatsappOffersCount = await tx.offer.count({
          where: {
            wholesalerId,
            channels: { has: 'whatsapp' },
            isActive: true,
            createdAt: { gte: startOfToday },
          },
        });
        if (whatsappOffersCount >= 12) {
          throw new Error('Has alcanzado el límite de 12 ofertas publicadas en WhatsApp por día.');
        }
      }

      // 4. Calcular costo total y verificar balance total
      let totalCost = 0;
      if (data.channels.includes('whatsapp')) totalCost += 3;
      if (data.featuredEnabled) totalCost += 5;
      if (data.flashDealEnabled) totalCost += 5;

      if (totalCost > 0) {
        const balance = await getCurrentBalanceInTx(tx, wholesalerId);
        if (balance < totalCost) {
          throw new Error(`Créditos insuficientes. Costo: ${totalCost} créditos (Tu saldo: ${balance}).`);
        }
      }

      // 5. Crear la oferta
      const newOffer = await tx.offer.create({
        data: {
          wholesalerId,
          productId: finalProductId,
          wholesalePrice: data.pricePerUnit,
          stockQty: data.stock,
          reachType: 'RADIUS',
          reachRadiusKm: 40,
          reachProvinceId: wholesaler.provinceId,
          originLat,
          originLng,
          channels: data.channels,
          featuredEnabled: data.featuredEnabled,
          flashDealEnabled: data.flashDealEnabled,
          flashDealPrice: data.flashDealPrice || null,
          flashDealStartAt: data.flashDealStartAt ? new Date(data.flashDealStartAt) : null,
          flashDealDurationMinutes: data.flashDealDurationMinutes,
          isActive: true,
        },
      });

      // 6. Consumir créditos para cada acción
      let queued = false;

      const rules = await tx.creditRule.findMany({
        where: { action: { in: ['whatsapp_appearance', 'featured_top3', 'flash_deal'] } }
      });
      const waRule = rules.find((r: any) => r.action === 'whatsapp_appearance');
      const featuredRule = rules.find((r: any) => r.action === 'featured_top3');
      const flashRule = rules.find((r: any) => r.action === 'flash_deal');

      if (data.channels.includes('whatsapp') && waRule) {
        const res = await consumeCreditsInTx(tx, wholesalerId, waRule.costCredits, waRule.description, waRule.id, newOffer.id);
        if (res.queued) queued = true;
      }

      if (data.featuredEnabled && featuredRule) {
        const res = await consumeCreditsInTx(tx, wholesalerId, featuredRule.costCredits, featuredRule.description, featuredRule.id, newOffer.id);
        if (res.queued) queued = true;
      }

      if (data.flashDealEnabled && flashRule) {
        const res = await consumeCreditsInTx(tx, wholesalerId, flashRule.costCredits, flashRule.description, flashRule.id, newOffer.id);
        if (res.queued) queued = true;
      }

      // Si algún consumo quedó encolado, desactivar temporalmente la oferta
      if (queued) {
        await tx.offer.update({
          where: { id: newOffer.id },
          data: { isActive: false },
        });
      }

      return { offerId: newOffer.id, queued };
    }, {
      timeout: 30000
    })
  );

  // Registro de Auditoría (AuditLog)
  await logAction({
    userId: wholesalerId,
    userRole: 'MAYORISTA',
    action: 'CREATE_OFFER',
    resourceType: 'Offer',
    resourceId: result.offerId,
    metadata: { productId: data.productId, stock: data.stock, price: data.pricePerUnit, queued: result.queued },
  });

  if (result.queued) {
    return { success: true, offerId: result.offerId, message: 'La oferta ha sido encolada para su publicación mañana debido a que has alcanzado tu tope diario de créditos.' };
  }

  return { success: true, offerId: result.offerId };
}

export const createOffer = withErrorHandling(createOfferInternal, {
  actionName: 'createOffer'
});

