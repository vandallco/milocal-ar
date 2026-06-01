'use server';

import { prisma } from '@/lib/dal/catalog';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { revalidatePath } from 'next/cache';
import { checkRateLimit, authRateLimit } from '@/lib/ratelimit';
import { requireRole } from '@/lib/auth-helpers';

/**
 * Motor de Envío Masivo para Fábricas (WhatsApp Blast)
 */
export async function sendFactoryWhatsAppBlast(data: {
  factoryId: string;
  provinceId?: string;
  cityId?: string;
  targetRoles: ('MAYORISTA' | 'MINORISTA')[];
  templateName: string;
  templateParams: string[];
}) {
  const session = await requireRole(['FACTORY', 'ADMIN']);
  const ratelimit = await checkRateLimit(session.user.id, authRateLimit);
  if (!ratelimit.success) throw new Error(ratelimit.error || "Límite excedido");

  const COST_PER_MESSAGE = 350;

  try {
    // Buscar los destinatarios según los filtros
    const recipients = await prisma.userProfile.findMany({
      where: {
        role: { in: data.targetRoles },
        isActive: true,
        provinceId: data.provinceId ? { equals: data.provinceId } : undefined,
        cityId: data.cityId ? { equals: data.cityId } : undefined,
        whatsappNumber: { not: "" }
      },
      include: { wallet: true }
    });

    if (recipients.length === 0) return { success: false, error: 'No se encontraron destinatarios.' };

    const totalCost = recipients.length * COST_PER_MESSAGE;
    const factory = await prisma.userProfile.findUnique({
      where: { id: data.factoryId },
      include: { wallet: true }
    });

    if (!factory?.wallet || Number(factory.wallet.balanceArg) < totalCost) {
      return { success: false, error: `Saldo insuficiente ($${totalCost}).` };
    }

    await prisma.$transaction([
      prisma.wallet.update({
        where: { id: factory.wallet.id },
        data: { balanceArg: { decrement: totalCost } }
      }),
      prisma.walletMovement.create({
        data: {
          walletId: factory.wallet.id,
          amount: -totalCost,
          type: 'FEE',
          description: `WhatsApp Blast: ${recipients.length} msg`,
          balanceBefore: Number(factory.wallet.balanceArg),
          balanceAfter: Number(factory.wallet.balanceArg) - totalCost
        }
      })
    ]);

    let successCount = 0;
    for (const user of recipients) {
      const res = await sendWhatsAppMessage(user.whatsappNumber!, data.templateName, 'es_AR', [
        { type: 'body', parameters: data.templateParams.map(p => ({ type: 'text', text: p })) }
      ]);
      if (res.success) successCount++;
    }

    revalidatePath('/shared/wallet');
    return { success: true, sentCount: successCount, totalCharged: totalCost };
  } catch (error: any) {
    console.error('[marketing] Error en WhatsApp Blast:', error);
    return { success: false, error: error.message || 'Error en el envío masivo.' };
  }
}

/**
 * Activa una Oferta Relámpago para un producto.
 */
export async function activateFlashOffer(inventoryId: string, durationHours: number = 24) {
  const session = await requireRole(['MAYORISTA', 'FACTORY', 'ADMIN']);
  const ratelimit = await checkRateLimit(session.user.id, authRateLimit);
  if (!ratelimit.success) throw new Error(ratelimit.error || "Límite excedido");

  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'FLASH_DEAL_PRICE' } });
    const price = parseInt(config?.value || '1500');

    const item = await prisma.inventory.findUnique({
      where: { id: inventoryId },
      include: { wholesaler: { include: { wallet: true } } }
    });

    if (!item?.wholesaler.wallet) return { success: false, error: 'Billetera no encontrada.' };
    if (Number(item.wholesaler.wallet.balanceArg) < price) return { success: false, error: 'Saldo insuficiente.' };

    const flashEndsAt = new Date();
    flashEndsAt.setHours(flashEndsAt.getHours() + durationHours);

    await prisma.$transaction([
      prisma.wallet.update({ where: { id: item.wholesaler.wallet.id }, data: { balanceArg: { decrement: price } } }),
      prisma.walletMovement.create({
        data: {
          walletId: item.wholesaler.wallet.id,
          amount: -price,
          type: 'FEE',
          description: `Oferta Flash: ${item.id}`,
          balanceBefore: Number(item.wholesaler.wallet.balanceArg),
          balanceAfter: Number(item.wholesaler.wallet.balanceArg) - price
        }
      }),
      prisma.inventory.update({ where: { id: inventoryId }, data: { isFlash: true, flashEndsAt } })
    ]);

    revalidatePath('/shared/oferta/' + inventoryId);
    return { success: true };
  } catch (error: any) {
    console.error('[marketing] Error en activateFlashOffer:', error);
    return { success: false, error: error.message || 'Error al activar oferta flash.' };
  }
}


