import { NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { requireAuth } from '@/lib/auth-helpers';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const session = await requireAuth({ redirectOnError: false });

    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const { provinceId, active } = await request.json();

    if (!provinceId) {
      return NextResponse.json({ error: 'provinceId es requerido' }, { status: 400 });
    }

    const province = await prisma.province.update({
      where: { id: provinceId },
      data: { active }
    });

    return NextResponse.json({ 
      success: true, 
      province: {
        id: province.id,
        name: province.name,
        active: province.active
      }
    });
  } catch (error: any) {
    logger.error('[API /admin/provinces/toggle] Error:', { error });
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

