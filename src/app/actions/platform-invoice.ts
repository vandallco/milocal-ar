'use server';

import { prisma } from "@/lib/dal/catalog";
import { logger } from "@/lib/logger";
import { requireRole } from "@/lib/auth-helpers";
import { randomInt } from 'crypto';

/**
 * 5.1: Generar reporte mensual de comisiones para la plataforma
 */
export async function generateMonthlyCommissionReport(month: number, year: number) {
  const session = await requireRole(['ADMIN']);
  try {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const transactions = await prisma.transaction.findMany({
      where: {
        status: 'COMPLETADO',
        completedAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        vendor: { select: { storeName: true, cuit: true } },
        buyer: { select: { storeName: true } }
      }
    });

    const totalVolume = transactions.reduce((acc, tx) => acc + Number(tx.totalAmount), 0);
    const totalCommissions = transactions.reduce((acc, tx) => acc + Number(tx.platformFee), 0);

    const reportData = transactions.map(tx => ({
      id: tx.id,
      date: tx.completedAt?.toISOString(),
      vendor: tx.vendor.storeName,
      vendorCuit: tx.vendor.cuit,
      buyer: tx.buyer.storeName,
      amount: Number(tx.totalAmount),
      commission: Number(tx.platformFee),
      feeRate: Number(tx.platformFeeRate) * 100 + "%"
    }));

    return {
      success: true,
      stats: {
        totalVolume,
        totalCommissions,
        count: transactions.length
      },
      data: reportData
    };
  } catch (error: any) {
    logger.error("Error al generar reporte de comisiones", { month, year, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * FIX-34b: Generar factura de comisión de plataforma (CPA) para una orden específica.
 */
export async function generatePlatformCommissionInvoice(orderId: string) {
  await requireRole(['ADMIN']);

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { wholesaler: true }
    });

    if (!order || !order.wholesalerId) throw new Error("Orden o vendedor no encontrado");

    // Buscamos el emisor (Plataforma/Admin)
    const admin = await prisma.userProfile.findFirst({
      where: { role: 'ADMIN' }
    });

    if (!admin) throw new Error("No se encontró un administrador para emitir la factura");

    const commissionAmount = Number(order.platformCpaFee);

    // Crear la factura
    const invoice = await prisma.invoice.create({
      data: {
        orderId: order.id,
        issuerId: admin.id,
        receiverId: order.wholesalerId,
        invoiceType: 'FACTURA_B',
        number: randomInt(100000, 999999),
        pointOfSale: 1,
        netAmount: commissionAmount,
        totalAmount: commissionAmount,
        cuitIssuer: admin.cuit || "30-00000000-1",
        cuitReceiver: order.wholesaler!.cuit || "00-00000000-0",
        status: 'APPROVED',
        items: {
          create: [{
            name: "Comisión CPA",
            description: `Comisión de Plataforma (CPA) - Pedido #${order.id.substring(0, 8)}`,
            quantity: 1,
            unitPrice: commissionAmount,
            subtotal: commissionAmount
          }]
        }

      }
    });

    return { success: true, invoiceId: invoice.id };
  } catch (error: any) {
    logger.error("Error al generar factura de comisión", { orderId, error: error.message });
    return { success: false, error: error.message };
  }
}

