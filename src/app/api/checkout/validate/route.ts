// src/app/api/checkout/validate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    await requireAuth({ redirectOnError: false });
    const { items } = await request.json();

    if (!items || !Array.isArray(items)) {
      return NextResponse.json({ success: false, error: 'Formato de items inválido' }, { status: 400 });
    }

    const report: any[] = [];
    let hasIssues = false;

    for (const item of items) {
      const inv = await prisma.inventory.findFirst({
        where: { 
          productId: item.id, 
          wholesalerId: item.wholesalerId 
        },
        include: { 
          product: { 
            include: { 
              tierPrices: true 
            } 
          }
        }
      });

      if (!inv || !inv.product.isActive) {
        report.push({ id: item.id, name: item.name, issue: 'INACTIVE', message: 'Producto ya no disponible' });
        hasIssues = true;
        continue;
      }

      if (inv.stockQty < item.quantity) {
        report.push({ id: item.id, name: inv.product.name, issue: 'OUT_OF_STOCK', message: `Stock insuficiente (Disponible: ${inv.stockQty})` });
        hasIssues = true;
      }

      // Validar precio (especialmente tiers)
      let currentPrice = Number(inv.wholesalePrice);
      const tierPrices = inv.product.tierPrices;
      if (tierPrices && tierPrices.length > 0) {
        const tier = [...tierPrices]
          .sort((a, b) => Number(b.minQty) - Number(a.minQty))
          .find(t => item.quantity >= t.minQty);
        if (tier) currentPrice = Number(tier.price);
      }

      if (Math.abs(currentPrice - item.price) > 0.01) {
        report.push({ 
          id: item.id, 
          name: inv.product.name, 
          issue: 'PRICE_CHANGED', 
          message: 'El precio ha cambiado',
          newPrice: currentPrice 
        });
        hasIssues = true;
      }
    }

    return NextResponse.json({ 
      success: true, 
      valid: !hasIssues, 
      report 
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

