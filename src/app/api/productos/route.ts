import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { checkRateLimit, productosLimit } from '@/lib/ratelimit';

export async function GET(request: NextRequest) {
  try {
    // Rate Limiting (0.7)
    const ip = request.headers.get('x-forwarded-for') || 'anonymous';
    const rateResult = await checkRateLimit(`productos:${ip}`, productosLimit);
    if (!rateResult.success) {
      return NextResponse.json({ success: false, error: rateResult.error || 'Demasiadas solicitudes' }, { status: 429 });
    }

    const products = await prisma.masterProduct.findMany({
      where: { isActive: true },
      select: { id: true, name: true, brand: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ success: true, products });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

