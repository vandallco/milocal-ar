import { NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

/**
 * API B2B: Sincronización Masiva de Productos desde ERP
 * Requiere Bearer Token (IntegrationKey)
 */
export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ml_')) {
    return NextResponse.json({ error: 'Missing or Invalid Token Format' }, { status: 401 });
  }

  const token = authHeader.split(' ')[1];

  try {
    // 1. Validar Token en DB
    const integration = await prisma.integrationKey.findUnique({
      where: { key: token }
    });

    if (!integration || !integration.active || !integration.userId) {
      return NextResponse.json({ error: 'Unauthorized or Inactive Key' }, { status: 401 });
    }

    // 2. Parsear Payload
    const body = await request.json();
    if (!Array.isArray(body.products)) {
      return NextResponse.json({ error: 'Payload must contain a "products" array' }, { status: 400 });
    }

    const { products } = body;
    const userId = integration.userId;

    // 3. Procesamiento en Batch (Upsert)
    // En un MVP sincrónico, limitamos a 500 productos por request para evitar timeouts.
    // Para catálogos más grandes (50k), este endpoint encolaría el payload en QStash.
    if (products.length > 500) {
      return NextResponse.json({ error: 'Max 500 products per request. Use pagination or background workers.' }, { status: 413 });
    }

    let successCount = 0;
    let errorCount = 0;

    for (const prod of products) {
      try {
        if (!prod.sku || !prod.name || !prod.categoryId) {
          errorCount++;
          continue;
        }

        await prisma.masterProduct.upsert({
          where: { sku: prod.sku },
          update: {
            name: prod.name,
            brand: prod.brand,
            categoryId: prod.categoryId,
            factoryCostPrice: prod.price,
            stockQty: prod.stock,
            isActive: prod.isActive ?? true,
            // Al actualizar por API, reseteamos el reloj de "Price Decay"
            updatedAt: new Date()
          },
          create: {
            sku: prod.sku,
            name: prod.name,
            brand: prod.brand || 'General',
            categoryId: prod.categoryId,
            factoryCostPrice: prod.price || 0,
            stockQty: prod.stock || 0,
            factoryId: userId,
            isActive: prod.isActive ?? true
          }
        });
        successCount++;
      } catch (err) {
        errorCount++;
      }
    }

    logger.info(`API Sync ERP: ${successCount} upserted, ${errorCount} failed`, { userId });

    return NextResponse.json({
      success: true,
      message: `Sync complete: ${successCount} products updated/created.`,
      errors: errorCount
    }, { status: 200 });

  } catch (error: any) {
    logger.error("Error en API ERP Sync:", { error: error.message });
    return NextResponse.json({ error: 'Internal Error', details: error.message }, { status: 500 });
  }
}

