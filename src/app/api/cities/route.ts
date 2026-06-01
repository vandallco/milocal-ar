import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { checkRateLimit, citiesLimit } from '@/lib/ratelimit';

export async function GET(request: NextRequest) {
  try {
    // Rate Limiting (0.7)
    const ip = request.headers.get('x-forwarded-for') || 'anonymous';
    const rateResult = await checkRateLimit(`cities:${ip}`, citiesLimit);
    if (!rateResult.success) {
      return NextResponse.json({ success: false, error: rateResult.error || 'Demasiadas solicitudes' }, { status: 429 });
    }

    const cities = await prisma.city.findMany({
      where: { active: true },
      select: { id: true, name: true, latitude: true, longitude: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ success: true, cities });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

