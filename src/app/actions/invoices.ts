'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from '@/lib/auth-helpers';
import { InvoiceType, InvoiceStatus } from "@prisma/client";

// Helper de sesión (build-safe)
async function getSession() {
  return await requireAuth();
}

/**
 * Generar una factura automáticamente para una orden entregada.
 */
export async function generateInvoice(orderId: string) {
  try {
    const session = await getSession();

    // 1. Obtener la orden con detalles
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        retailer: { select: { id: true, cuit: true, role: true, storeName: true } },
        wholesaler: { select: { id: true, cuit: true, role: true, storeName: true } },
        items: true,
        invoice: true
      }
    });

    if (!order) return { success: false, error: 'Pedido no encontrado.' };
    
    // NC2: Ownership check
    if (session.user.id !== order.wholesalerId && session.user.role !== 'ADMIN') {
      return { success: false, error: 'No autorizado para facturar este pedido.' };
    }

    if (order.status !== 'COMPLETADO') return { success: false, error: 'Solo se pueden facturar pedidos entregados.' };
    if (order.invoice) return { success: false, error: 'Este pedido ya fue facturado.' };

    // 2. Determinar tipo de factura
    if (!order.wholesaler) return { success: false, error: 'La orden no tiene un mayorista asociado.' };

    let invoiceType: InvoiceType = InvoiceType.FACTURA_B;
    if (order.wholesaler.cuit && order.retailer.cuit) {
      invoiceType = InvoiceType.FACTURA_A;
    } else if (order.wholesaler.cuit) {
      invoiceType = InvoiceType.FACTURA_B;
    } else {
      invoiceType = InvoiceType.FACTURA_C; 
    }


    // 3. Cálculos de montos (FIX 1.6 âñ,��?� IVA multi-alícuota dinámico)
    let netAmount = 0;
    let ivaAmount = 0;
    const ivaBreakdown: Record<string, number> = { "0.00": 0, "10.50": 0, "21.00": 0, "27.00": 0 };
    const VALID_IVA_RATES = [0, 10.5, 21, 27];
    const invoiceItems: any[] = [];

    for (const item of order.items) {
      const product = await prisma.masterProduct.findUnique({ where: { id: item.productId } });
      const ivaRate = Number((product as any)?.ivaRate || 21);
      
      if (!VALID_IVA_RATES.includes(ivaRate)) {
        throw new Error(`Alícuota de IVA inválida (${ivaRate}) para el producto ${item.productId}`);
      }

      const itemTotal = Number(item.unitPrice) * Number(item.quantity);
      const itemNet = itemTotal / (1 + (Number(ivaRate) / 100));
      const itemIva = itemTotal - itemNet;

      netAmount += Number(itemNet);
      ivaAmount += Number(itemIva);
      const rateKey = ivaRate.toFixed(2);
      ivaBreakdown[rateKey] = (ivaBreakdown[rateKey] || 0) + itemIva;

      invoiceItems.push({
        productId: item.productId,
        name: (product as any)?.name || "Producto",
        description: (product as any)?.description || "",
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        ivaRate: ivaRate,
        subtotal: itemTotal
      });
    }

    // 4. Crear la factura AT�"MICAMENTE (P9 âñ,��?� Race Condition en numeración)
    const result = await prisma.$transaction(async (tx) => {
      // Bloqueamos la fila del emisor para evitar que otro proceso genere una factura al mismo tiempo
      await tx.$executeRaw`SELECT id FROM "UserProfile" WHERE id = ${order.wholesalerId!} FOR UPDATE`;
      
      const lastInvoice = await tx.invoice.findFirst({
        where: { issuerId: order.wholesalerId! },
        orderBy: { number: 'desc' },
        select: { number: true }
      });

      const number = (lastInvoice?.number || 0) + 1;
      const pointOfSale = 1;

      return await tx.invoice.create({
        data: {
          orderId: order.id,
          issuerId: order.wholesalerId!,
          receiverId: order.retailerId,
          invoiceType,
          number,
          pointOfSale,
          netAmount,
          ivaAmount,
          iibbAmount: 0,
          totalAmount: Number(order.totalAmount),
          cuitIssuer: order.wholesaler!.cuit || "",
          cuitReceiver: order.retailer.cuit || "",
          status: 'PENDING',

          metadata: { ivaBreakdown },
          items: {
            create: invoiceItems
          }
        }
      });
    });

    return { success: true, invoice: JSON.parse(JSON.stringify(result)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Generar factura para una PurchaseOrder (Mayorista -> Fábrica)
 */
export async function generatePurchaseOrderInvoice(poId: string) {
  try {
    const session = await getSession();

    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        buyer: { select: { id: true, cuit: true, storeName: true } },
        supplier: { select: { id: true, cuit: true, storeName: true } },
      }
    });

    if (!po) return { success: false, error: 'Orden no encontrada.' };

    // NC3: Ownership check
    if (session.user.id !== po.supplierId && session.user.id !== po.buyerId && session.user.role !== 'ADMIN') {
      return { success: false, error: 'No autorizado para facturar esta orden.' };
    }
    
    let invoiceType: InvoiceType = InvoiceType.FACTURA_C;
    if (po.supplier.cuit && po.buyer.cuit) invoiceType = InvoiceType.FACTURA_A;
    else if (po.supplier.cuit) invoiceType = InvoiceType.FACTURA_B;

    // FIX 1.6: Lógica multi-alícuota para PO
    let netAmount = 0;
    let ivaAmount = 0;
    const items = po.items as any[];
    const invoiceItems: any[] = [];

    for (const item of items) {
      const ivaRate = Number(item.ivaRate || 21);
      const itemTotal = Number(item.unitPrice) * Number(item.quantity);
      const itemNet = itemTotal / (1 + (ivaRate / 100));
      const itemIva = itemTotal - itemNet;

      netAmount += Number(itemNet);
      ivaAmount += Number(itemIva);

      invoiceItems.push({
        productId: item.productId,
        name: item.name,
        description: item.description || "",
        quantity: Number(item.quantity),
        unitPrice: item.unitPrice,
        ivaRate: ivaRate,
        subtotal: itemTotal
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Bloqueo para evitar race condition (P9)
      await tx.$executeRaw`SELECT id FROM "UserProfile" WHERE id = ${po.supplierId} FOR UPDATE`;
      
      const lastInvoice = await tx.invoice.findFirst({
        where: { issuerId: po.supplierId },
        orderBy: { number: 'desc' },
        select: { number: true }
      });
      
      const number = (lastInvoice?.number || 0) + 1;

      return await tx.invoice.create({
        data: {
          orderId: po.id, 
          issuerId: po.supplierId || "",
          receiverId: po.buyerId || "",
          invoiceType,

          number,
          pointOfSale: 1,
          netAmount,
          ivaAmount,
          totalAmount: Number(po.totalAmount),
          cuitIssuer: po.supplier.cuit,
          cuitReceiver: po.buyer.cuit,
          status: 'PENDING',
          items: {
            create: invoiceItems
          }
        }
      });
    });

    return { success: true, invoice: result };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener la factura de una orden
 */
export async function getOrderInvoice(orderId: string) {
  const session = await getSession();
  if (!session?.user?.id) return null;

  const invoice = await prisma.invoice.findUnique({
    where: { orderId },
    include: {
      issuer: { select: { storeName: true, cuit: true, role: true, city: true, address: true } },
      receiver: { select: { storeName: true, cuit: true, role: true, city: true, address: true } },
      order: { 
        include: { 
          items: { include: { product: { select: { name: true } } } } 
        } 
      }
    }
  });

  if (!invoice) return null;

  // NC1: Ownership check
  if (invoice.issuerId !== session.user.id && invoice.receiverId !== session.user.id && session.user.role !== 'ADMIN') {
    return null;
  }

  return JSON.parse(JSON.stringify(invoice));
}

/**
 * Obtener facturas del usuario
 */
export async function getUserInvoices(roleFilter?: 'issued' | 'received', limit: number = 20, offset: number = 0) {
  const session = await getSession();
  if (!session?.user?.id) return { invoices: [], total: 0 };

  const where: any = {};
  if (roleFilter === 'issued') {
    where.issuerId = session.user.id;
  } else if (roleFilter === 'received') {
    where.receiverId = session.user.id;
  } else {
    where.OR = [
      { issuerId: session.user.id },
      { receiverId: session.user.id }
    ];
  }

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        order: { select: { id: true, createdAt: true, totalAmount: true } },
        issuer: { select: { storeName: true } },
        receiver: { select: { storeName: true } }
      },
      orderBy: { issuedAt: 'desc' },
      take: limit,
      skip: offset
    }),
    prisma.invoice.count({ where })
  ]);

  return { 
    invoices: JSON.parse(JSON.stringify(invoices)), 
    total 
  };
}

/**
 * Marcar factura como aprobada (para integración futura)
 */
export async function markInvoiceApproved(invoiceId: string, cae: string, caeExpiration: Date) {
  const session = await getSession();
  if (!session?.user?.id) return { success: false, error: 'No autorizado' };

  try {
    await prisma.invoice.update({
      where: { 
        id: invoiceId,
        issuerId: session.user.id
      },
      data: {
        status: 'APPROVED',
        cae,
        caeExpiration,
        afipProcessedAt: new Date()
      }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: 'No se pudo actualizar la factura' };
  }
}

/**
 * Estadísticas de facturación para el mayorista
 */
export async function getInvoiceStats(role?: 'MAYORISTA' | 'FABRICA') {
  const session = await getSession();
  const currentRole = role || session.user.role;
  
  if (!session?.user?.id || (currentRole !== 'MAYORISTA' && currentRole !== 'FABRICA')) {
    return { totalFacturado: 0, cantidadFacturas: 0, pendientesAFIP: 0, totalIVA: 0 };
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const invoices = await prisma.invoice.findMany({
    where: {
      issuerId: session.user.id,
      issuedAt: { gte: startOfMonth }
    }
  });

  const stats = invoices.reduce((acc, inv) => {
    acc.totalFacturado += Number(inv.totalAmount);
    acc.cantidadFacturas += 1;
    acc.totalIVA += Number(inv.ivaAmount);
    if (inv.status === 'PENDING') acc.pendientesAFIP += 1;
    return acc;
  }, { totalFacturado: 0, cantidadFacturas: 0, pendientesAFIP: 0, totalIVA: 0 });

  return stats;
}

/**
 * Helper interno: Generar string legible del comprobante
 */
export async function generateReceiptNumber(pointOfSale: number, number: number) {
  const pos = String(pointOfSale).padStart(4, '0');
  const num = String(number).padStart(8, '0');
  return `${pos}-${num}`;
}


