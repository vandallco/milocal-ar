import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/dal/catalog';
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const provinces = await prisma.province.findMany({
      take: 25,
      include: {
        _count: {
          select: {
            users: true,
          }
        },
        users: {
          select: {
            role: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    const formattedProvinces = provinces.map(p => {
      const userCount = p._count.users;
      const sellerCount = p.users.filter(u => u.role === 'MAYORISTA').length;
      const factoryCount = p.users.filter(u => u.role === 'FABRICA').length;
      const retailerCount = p.users.filter(u => u.role === 'MINORISTA').length;

      return {
        id: p.id,
        name: p.name,
        active: p.active,
        userCount,
        sellerCount,
        factoryCount,
        retailerCount
      };
    });

    return NextResponse.json({ provinces: formattedProvinces });
  } catch (error: any) {
    logger.error('[API /admin/provinces] Error:', { error });
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

