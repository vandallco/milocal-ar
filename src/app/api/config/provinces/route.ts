// API pública de provincias �?" no requiere autenticación para lectura
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

import { getCache, setCache } from '@/lib/redis';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const onlyActive = searchParams.get('active') !== 'false'; // Default a true

    const cacheKey = `provinces:active=${onlyActive}`;
    const cached = await getCache<any[]>(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    const provinces = await prisma.province.findMany({
      where: onlyActive ? { active: true } : {},
      select: {
        id: true,
        name: true,
        active: true,
        announcement: true
      },
      orderBy: { name: 'asc' },
      take: 50 // Security boundary
    });

    await setCache(cacheKey, provinces, 300); // 5 min
    return NextResponse.json(provinces);
  } catch (error: any) {
    logger.error('[API /config/provinces] Error:', { error });
    return NextResponse.json([], { status: 500 });
  }
}

