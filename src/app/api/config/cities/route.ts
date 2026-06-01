import { NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const provinceId = searchParams.get('provinceId');

  try {
    const cities = await prisma.city.findMany({
      take: 25,
      where: provinceId ? { provinceId } : {},
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(cities);
  } catch (error: any) {
    logger.error('[API Cities] Error fetching cities:', { error });
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

