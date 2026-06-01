import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';
import crypto from 'crypto';

/**
 * Webhook receptor universal para conectores externos.
 * Soporta: VTEX, WooCommerce, Tienda Nube, Shopify, MercadoLibre, Custom
 *
 * POST /api/webhooks/connector
 * Headers:
 *   x-connector-id: ID de la integración en MiLocal.Ar
 *   x-webhook-signature: HMAC-SHA256 del body (opcional, si configurado)
 * Body:
 *   { type: "STOCK_UPDATE" | "ORDER_STATUS" | "PRODUCT_SYNC", payload: {...} }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const connectorId = req.headers.get('x-connector-id');
    const signature = req.headers.get('x-webhook-signature');

    if (!connectorId) {
      return NextResponse.json({ error: 'Missing x-connector-id header' }, { status: 400 });
    }

    // 1. Buscar integración activa
    const integration = await prisma.externalIntegration.findFirst({
      where: { id: connectorId, isActive: true },
      include: { user: true }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Integration not found or inactive' }, { status: 404 });
    }

    // 2. Verificar firma HMAC si está configurada
    if (integration.webhookSecret) {
      if (!signature) {
        logger.error(`ÑO Webhook conector: Firma faltante para integracion ${connectorId}`);
        return NextResponse.json({ error: 'Missing x-webhook-signature header' }, { status: 401 });
      }

      const expected = crypto
        .createHmac('sha256', integration.webhookSecret)
        .update(body)
        .digest('hex');
      
      if (signature !== `sha256=${expected}`) {
        logger.error(`ÑO Webhook conector: Firma INVÁLIDA para integracion ${connectorId}`);
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
      }
      logger.info(`ño. Webhook conector: Firma verificada para integracion ${connectorId}`);
    } else {
      logger.warn(`�s�️ Webhook conector: Sin secreto configurado para integracion ${connectorId}`);
    }

    // 3. Parsear payload
    let data: any;
    try {
      data = JSON.parse(body);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { type, payload } = data;

    // 4. Procesar según tipo de evento
    switch (type) {
      case 'STOCK_UPDATE':
        await handleStockUpdate(integration.userId, payload);
        break;
      case 'ORDER_STATUS':
        await handleOrderStatus(payload);
        break;
      case 'PRODUCT_SYNC':
        await handleProductSync(integration.userId, payload);
        break;
      default:
        return NextResponse.json({ error: `Unknown event type: ${type}` }, { status: 400 });
    }

    // 5. Actualizar timestamp de última sincronización
    await prisma.externalIntegration.update({
      where: { id: connectorId },
      data: { lastSyncAt: new Date(), lastSyncError: null }
    });

    return NextResponse.json({ success: true, processed: type });

  } catch (error: any) {
    logger.error('[CONNECTOR_WEBHOOK] Error:', { error });
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

/**
 * GET /api/webhooks/connector �?" info pública del endpoint
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/webhooks/connector',
    version: '1.0',
    supportedEvents: ['STOCK_UPDATE', 'ORDER_STATUS', 'PRODUCT_SYNC'],
    requiredHeaders: ['x-connector-id'],
    optionalHeaders: ['x-webhook-signature'],
    documentation: 'https://milocal.ar/docs/api/connectors',
  });
}

// ==============================================
// Handlers de eventos
// ==============================================

async function handleStockUpdate(userId: string, payload: {
  sku: string;
  externalProductId?: string;
  stockQty?: number;
  price?: number;
}) {
  // Buscar producto por SKU o por externalId en el inventario del usuario
  const inventory = await prisma.inventory.findFirst({
    where: {
      wholesalerId: userId,
      product: {
        OR: [
          { id: payload.sku },
          { barCode: payload.sku },
          { name: { contains: payload.sku, mode: 'insensitive' } }
        ]
      }
    }
  });

  if (!inventory) {
    logger.warn(`[CONNECTOR] No inventory found for SKU: ${payload.sku} (user: ${userId})`);
    return;
  }

  const updateData: any = {};
  if (payload.stockQty !== undefined) updateData.stockQty = payload.stockQty;
  if (payload.price !== undefined)    updateData.wholesalePrice = payload.price;

  if (Object.keys(updateData).length > 0) {
    await prisma.inventory.update({
      where: { id: inventory.id },
      data: updateData
    });
    logger.info(`[CONNECTOR] Updated inventory ${inventory.id}: `, updateData);
  }
}

async function handleOrderStatus(payload: {
  externalOrderId: string;
  internalOrderId?: string;
  status: string;
}) {
  if (!payload.internalOrderId) return;

  // Mapear status externos a los internos de MiLocal.Ar
  const statusMap: Record<string, string> = {
    'approved':   'ACCEPTED',
    'processing': 'PREPARING',
    'shipped':    'SHIPPED',
    'COMPLETADO':  'COMPLETADO',
    'cancelled':  'CANCELLED',
    'refunded':   'CANCELLED',
  };

  const internalStatus = statusMap[payload.status.toLowerCase()];
  if (!internalStatus) return;

  await prisma.order.update({
    where: { id: payload.internalOrderId },
    data: { status: internalStatus as any }
  }).catch((e: Error) => logger.warn('[CONNECTOR] Order update failed:', { message: e.message }));
}

async function handleProductSync(userId: string, payload: {
  products: Array<{
    sku: string;
    name: string;
    price: number;
    stock: number;
    category?: string;
  }>
}) {
  // Solo actualiza stock y precio de productos existentes
  // No crea productos nuevos en MiLocal.Ar (requiere aprobación manual)
  if (!Array.isArray(payload.products)) return;

  for (const product of payload.products.slice(0, 100)) { // límite 100 por sync
    const inventory = await prisma.inventory.findFirst({
      where: {
        wholesalerId: userId,
        product: {
          OR: [
            { barCode: product.sku },
            { name: { contains: product.name, mode: 'insensitive' } }
          ]
        }
      }
    });

    if (inventory) {
      await prisma.inventory.update({
        where: { id: inventory.id },
        data: {
          stockQty: product.stock,
          wholesalePrice: product.price,
        }
      });
    }
  }
  
  logger.info(`[CONNECTOR] Product sync for user ${userId}: ${payload.products.length} products processed`);
}

