'use server';

import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { TransactionStatus, TransactionRole } from "@prisma/client";
import { logger } from "@/lib/logger";
import { z } from "zod";
import { randomUUID } from "crypto";
import { processReferralReward } from "@/lib/growth";
import { requireAuth } from "@/lib/auth-helpers";
import { PLATFORM_CONFIG } from "@/lib/constants";
import { getPlatformConfig } from "@/lib/platform-config";
import { mpPreference } from "@/lib/mercadopago";

/**
 * 2.0: Crear preferencia de MercadoPago para la seña (10%)
 */
export async function createSenaPreference(orderId: string) {
  const session = await requireAuth();
  
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: true } } }
    });
    
    if (!order) throw new Error("Orden no encontrada");

    // IDOR Protection: Solo el minorista dueño del pedido puede generar el pago
    if (order.retailerId !== session.user.id) {
      throw new Error("No autorizado para generar pago de este pedido.");
    }



    const senaRate = await getPlatformConfig('SENA_DEFAULT_PERCENTAGE');
    const senaAmount = Number(order.totalAmount) * Number(senaRate);
    
    if (!mpPreference) throw new Error("Servicio de pagos no configurado");

    const preference = await mpPreference.create({
      body: {
        items: [
          {
            id: order.id,
            title: `Seña Pedido MiLocal #${order.id.slice(0,8)}`,
            quantity: 1,
            unit_price: senaAmount,
            currency_id: 'ARS'
          }
        ],
        back_urls: {
          success: `${process.env.NEXT_PUBLIC_APP_URL}/shared/pedidos/${order.id}?payment=success`,
          failure: `${process.env.NEXT_PUBLIC_APP_URL}/shared/pedidos/${order.id}?payment=failure`,
          pending: `${process.env.NEXT_PUBLIC_APP_URL}/shared/pedidos/${order.id}?payment=pending`
        },
        auto_return: 'approved',
        notification_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/mercadopago`,
        external_reference: order.id,
        metadata: {
          order_id: order.id,
          buyer_id: session.user.id,
          type: 'SENA'
        }
      }
    });
    
    return { success: true, initPoint: preference.init_point, preferenceId: preference.id };
  } catch (error: any) {
    logger.error("Error al crear preferencia MP", { orderId, error: error.message });
    return { success: false, error: "Error al procesar el pago" };
  }
}

const IdSchema = z.string().min(1);
const CoordSchema = z.number().min(-90).max(90);

/**
 * Helper para calcular distancia entre dos puntos (GPS)
 */
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // Radio de la Tierra en metros
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * 2.1a: Crear transacción de Escrow �?" FUNCI�"N INTERNA (sin auth)
 * Usada por: webhook de MercadoPago (sin sesión de usuario)
 * FIX V-05: El webhook llamaba a createEscrowTransaction con requireAuth �?' fallaba silenciosamente
 */
export async function createEscrowTransactionInternal(
  orderId: string,
  mpPaymentId: string,
  amount: number,
  retailerId: string,
  wholesalerId: string
) {
  try {
    const validOrderId = IdSchema.parse(orderId);

    const order = await prisma.order.findUnique({
      where: { id: validOrderId },
      include: { retailer: true, wholesaler: true }
    });

    if (!order) throw new Error("Orden no encontrada");

    // Verificar consistencia de datos (el caller webhook provee IDs del pago)
    if (order.retailerId !== retailerId || order.wholesalerId !== wholesalerId) {
      throw new Error('Datos de orden inconsistentes con el pago recibido');
    }

    const platformFeeRate = await getPlatformConfig('COMMISSION_RATE'); // Comisión plataforma (v3.0)
    const platformFee = Number(order.totalAmount) * Number(platformFeeRate);

    // FIX-07: Transacción atómica para evitar doble creación
    const transaction = await prisma.$transaction(async (tx) => {
      // 1. Crear Escrow
      const newTx = await tx.transaction.create({
        data: {
          orderId: validOrderId,
          buyerId: order.retailerId,
          vendorId: order.wholesalerId!,
          totalAmount: amount, // Monto en Escrow (Seña)
          platformFee, // 0.5% del TOTAL de la orden
          platformFeeRate,
          senaAmount: amount,
          senaPaidAt: new Date(),
          mpPaymentId,
          status: 'SENADO',
          autoAcceptDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000)
        }
      });

      // 2. FIX-03: Marcar orden como isPaid
      await tx.order.update({
        where: { id: validOrderId },
        data: { isPaid: true }
      });

      return newTx;
    });

    logger.info("ño. Escrow creado desde webhook MP", { orderId, transactionId: transaction.id });
    return { success: true, transactionId: transaction.id };
  } catch (error: any) {
    logger.error("Error al crear transacción escrow (internal)", { orderId, error: error.message });
    return { success: false, error: "Error interno" };
  }
}

/**
 * 2.1b: Crear transacción de Escrow �?" Server Action pública (CON auth)
 * Usada por: clientes autenticados
 */
export async function createEscrowTransaction(orderId: string, mpPaymentId: string, amount: number) {
  const session = await requireAuth();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { retailerId: true, wholesalerId: true }
  });

  if (!order) return { success: false, error: "Orden no encontrada" };
  if (order.retailerId !== session.user.id && order.wholesalerId !== session.user.id) {
    return { success: false, error: "No autorizado" };
  }

  return createEscrowTransactionInternal(orderId, mpPaymentId, amount, order.retailerId, order.wholesalerId!);
}

/**
 * 2.2: Comprador inicia tránsito (GPS Check-in)
 */
export async function buyerStartTransit(transactionId: string, lat: number, lng: number) {
  const session = await requireAuth();

  try {
    const txId = IdSchema.parse(transactionId);
    const validLat = CoordSchema.parse(lat);
    const validLng = CoordSchema.parse(lng);

    const tx = await prisma.transaction.findUnique({ where: { id: txId } });
    if (!tx || tx.buyerId !== session.user.id) throw new Error("No autorizado");

    await prisma.transaction.update({
      where: { id: txId },
      data: {
        checkinBuyerLat: validLat,
        checkinBuyerLng: validLng,
        checkinBuyerTimestamp: new Date(),
        status: 'EN_CAMINO'
      }
    });
    revalidatePath(`/minorista/pedidos/${txId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: "Error interno" };
  }
}

/**
 * 2.3: Vendedor genera QR al detectar cercanía del comprador
 */
export async function vendorGenerateQR(transactionId: string, vendorLat: number, vendorLng: number) {
  const session = await requireAuth();

  try {
    const txId = IdSchema.parse(transactionId);
    const validLat = CoordSchema.parse(vendorLat);
    const validLng = CoordSchema.parse(vendorLng);

    const tx = await prisma.transaction.findUnique({
      where: { id: txId }
    });

    if (!tx || tx.vendorId !== session.user.id) {
      throw new Error("No autorizado");
    }

    if (!tx.checkinBuyerLat || !tx.checkinBuyerLng) {
      throw new Error("El comprador aún no ha iniciado el tránsito.");
    }

    const distance = haversineDistance(
      Number(tx.checkinBuyerLat), Number(tx.checkinBuyerLng),
      validLat, validLng
    );

    // FIX-03: Si está a más de 500 metros, no permitimos generar QR (Seguridad)
    if (distance > 500) {
      throw new Error("El comprador está demasiado lejos para validar la entrega.");
    }

    // V-04: Usar randomUUID() en lugar de Math.random() �?" 48 bits de entropía + expiración 15min
    const qrCode = `TRANS-${txId}-${randomUUID().replace(/-/g, '').substring(0, 12)}`;
    
    await prisma.transaction.update({
      where: { id: txId },
      data: {
        qrCode,
        qrExpiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 min validez
        checkinVendorLat: validLat,
        checkinVendorLng: validLng,
        checkinVendorTimestamp: new Date(),
        status: 'EN_LOCAL'
      }
    });

    return { success: true, qrCode };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 2.4: Comprador escanea QR y confirma recepción
 */
export async function buyerConfirmDelivery(transactionId: string, scannedQR: string) {
  const session = await requireAuth();

  try {
    const txId = IdSchema.parse(transactionId);
    const qr = z.string().min(1).parse(scannedQR);

    const tx = await prisma.transaction.findUnique({
      where: { id: txId }
    });

    if (!tx || tx.buyerId !== session.user.id) {
      throw new Error("No autorizado");
    }

    if (tx.qrCode !== qr) {
      throw new Error("Código QR inválido o expirado.");
    }

    if (tx.qrExpiresAt && tx.qrExpiresAt < new Date()) {
      throw new Error("El código QR ha expirado.");
    }

    // Liquidación directa a COMPLETADO al escanear QR
    await prisma.$transaction(async (txPrisma) => {
      // 1. Actualizar Transacción
      await txPrisma.transaction.update({
        where: { id: txId },
        data: {
          qrScannedAt: new Date(),
          confirmedByBuyer: true,
          confirmedByVendor: true,
          status: 'COMPLETADO',
          completedAt: new Date()
        }
      });

      // 2. Actualizar Orden
      const order = await txPrisma.order.update({
        where: { id: tx.orderId, status: { not: 'COMPLETADO' } },
        data: { status: 'COMPLETADO' }
      });

      // 3. Liquidar fondos netos al wallet del vendedor
      let wallet = await txPrisma.wallet.findUnique({ where: { wholesalerId: tx.vendorId } });
      if (!wallet) wallet = await txPrisma.wallet.create({ data: { wholesalerId: tx.vendorId, balanceArg: 0 } });
      
      const payoutAmount = Number(order.totalAmount) - Number(tx.platformFee);
      const balanceBefore = Number(wallet.balanceArg);
      const balanceAfter = balanceBefore + payoutAmount;

      await txPrisma.wallet.update({
        where: { id: wallet.id },
        data: { balanceArg: balanceAfter }
      });

      await txPrisma.walletMovement.create({
        data: {
          walletId: wallet.id,
          type: 'ORDER_PAYMENT',
          amount: payoutAmount,
          description: `Liquidación Escrow MP #${tx.id.slice(0, 8)}`,
          referenceId: tx.id,
          balanceBefore,
          balanceAfter
        }
      });

      // 4. Cerrar chat para el vendedor
      await txPrisma.orderChat.update({
        where: { orderId: order.id },
        data: {
          status: 'CLOSED_FOR_VENDOR',
          closedAt: new Date(),
          closeReason: 'DELIVERY_CONFIRMED'
        }
      }).catch(() => {/* Si no hay chat, ignorar */});

      // 5. Acumular puntos por compra
      const pointsEarned = Math.floor(Number(order.totalAmount) / 1000) * 10;
      if (pointsEarned > 0) {
        await txPrisma.userProfile.update({
          where: { id: order.retailerId },
          data: { loyaltyPoints: { increment: pointsEarned } }
        });
        await txPrisma.pointsLedger.create({
          data: {
            userId: order.retailerId,
            points: pointsEarned,
            reason: 'COMPRA',
            referenceId: order.id
          }
        });

        // 6. Recompensa por referido (Primera compra)
        await processReferralReward(order.retailerId, txPrisma);
      }
    });

    revalidatePath(`/minorista/pedidos`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 2.5a: Vendedor confirma entrega �?" FUNCI�"N INTERNA (sin auth)
 * Usada por: cron maestro para auto-confirmación de entregas vencidas
 * FIX V-02: El cron llamaba a vendorConfirmDelivery con requireAuth �?' fallaba silenciosamente �?' escrow stuck
 */
export async function vendorConfirmDeliveryInternal(transactionId: string) {
  try {
    const txId = IdSchema.parse(transactionId);
    const transactionRecord = await prisma.transaction.findUnique({
      where: { id: txId }
    });

    if (!transactionRecord) throw new Error("Transacción no encontrada");

    if (!transactionRecord.confirmedByBuyer) {
      throw new Error("El comprador aún no ha confirmado la recepción.");
    }

    await prisma.$transaction(async (tx) => {
      // 1. Actualizar Transacción
      await tx.transaction.update({
        where: { id: txId },
        data: {
          confirmedByVendor: true,
          status: 'COMPLETADO',
          completedAt: new Date()
        }
      });

      // 2. Actualizar Orden (FIX-07 Guard check)
      const order = await tx.order.update({
        where: { id: transactionRecord.orderId, status: { not: 'COMPLETADO' } },
        data: { status: 'COMPLETADO' }
      });

      // FIX-03: Liquidar fondos netos al wallet del vendedor
      let wallet = await tx.wallet.findUnique({ where: { wholesalerId: transactionRecord.vendorId } });
      if (!wallet) wallet = await tx.wallet.create({ data: { wholesalerId: transactionRecord.vendorId, balanceArg: 0 } });
      
      const payoutAmount = Number(order.totalAmount) - Number(transactionRecord.platformFee);
      const balanceBefore = Number(wallet.balanceArg);
      const balanceAfter = balanceBefore + payoutAmount;

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceArg: balanceAfter }
      });

      await tx.walletMovement.create({
        data: {
          walletId: wallet.id,
          type: 'ORDER_PAYMENT',
          amount: payoutAmount,
          description: `Liquidación Escrow MP #${transactionRecord.id.slice(0, 8)}`,
          referenceId: transactionRecord.id,
          balanceBefore,
          balanceAfter
        }
      });


      // 3. FIX-19c: Cerrar chat para el vendedor
      await tx.orderChat.update({
        where: { orderId: order.id },
        data: {
          status: 'CLOSED_FOR_VENDOR',
          closedAt: new Date(),
          closeReason: 'DELIVERY_CONFIRMED'
        }
      }).catch(() => {/* Si no hay chat, ignorar */});

      // 4. FIX-22a: Acumular puntos por compra
      const pointsEarned = Math.floor(Number(order.totalAmount) / 1000) * 10;
      if (pointsEarned > 0) {
        await tx.userProfile.update({
          where: { id: order.retailerId },
          data: { loyaltyPoints: { increment: pointsEarned } }
        });
        await tx.pointsLedger.create({
          data: {
            userId: order.retailerId,
            points: pointsEarned,
            reason: 'COMPRA',
            referenceId: order.id
          }
        });

        // 5. FIX-23c: Recompensa por referido (Primera compra)
        await processReferralReward(order.retailerId, tx);
      }
    });

    logger.info("ño. Entrega confirmada automáticamente por cron", { transactionId: txId });
    return { success: true };
  } catch (error: any) {
    logger.error("Error en confirmación automática de entrega", { transactionId, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * 2.5b: Vendedor confirma entrega �?" Server Action pública (CON auth)
 * Usada por: vendedores autenticados desde la UI
 */
export async function vendorConfirmDelivery(transactionId: string) {
  const session = await requireAuth();

  try {
    const txId = IdSchema.parse(transactionId);
    const tx = await prisma.transaction.findUnique({
      where: { id: txId }
    });

    if (!tx || tx.vendorId !== session.user.id) {
      throw new Error("No autorizado");
    }

    revalidatePath(`/mayorista/pedidos`);
    return vendorConfirmDeliveryInternal(txId);
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * 2.6: Reportar problema (Abre Disputa)
 */
export async function reportTransactionProblem(transactionId: string, description: string, role: TransactionRole) {
  const session = await requireAuth();

  try {
    const txId = IdSchema.parse(transactionId);
    const desc = z.string().min(10).max(2000).parse(description);

    const tx = await prisma.transaction.findUnique({ where: { id: txId } });
    if (!tx) throw new Error("No encontrado");

    if (tx.buyerId !== session.user.id && tx.vendorId !== session.user.id) {
       throw new Error("No autorizado");
    }

    await prisma.transaction.update({
      where: { id: txId },
      data: {
        status: 'DISPUTED',
        problemReported: true,
        problemDescription: desc,
        problemReportedAt: new Date(),
        disputeOpenedAt: new Date()
      }
    });

    await prisma.dispute.create({
      data: {
        transactionId: txId,
        reporterId: session.user.id,
        reportedId: session.user.id === tx.buyerId ? tx.vendorId : tx.buyerId,
        orderId: tx.orderId,
        openedBy: role,
        reason: desc,
        status: 'OPEN'
      }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

