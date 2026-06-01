// src/app/api/tienda/check-slug/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug');

    if (!slug) {
      return NextResponse.json({ available: false, reason: 'missing' }, { status: 400 });
    }

    // 1. Validar formato (solo minúsculas, números y guiones)
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      return NextResponse.json({ available: false, reason: 'format' });
    }

    // 2. Obtener sesión del usuario actual
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    // 3. Buscar slug en la base de datos
    const page = await prisma.mayoristaPage.findUnique({
      where: { slug }
    });

    if (!page) {
      return NextResponse.json({ available: true });
    }

    // 4. Si el slug es del mismo usuario que consulta, está disponible para él
    if (userId && page.userId === userId) {
      return NextResponse.json({ available: true });
    }

    // 5. El slug ya está tomado por otro usuario
    return NextResponse.json({ available: false, reason: 'taken' });
  } catch (error: any) {
    console.error('[check-slug] Error:', error);
    return NextResponse.json({ available: false, error: error.message }, { status: 500 });
  }
}

