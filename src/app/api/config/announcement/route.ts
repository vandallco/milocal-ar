import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/dal/catalog';

export async function GET() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: {
      provinceId: true,
      cityId: true
    }
  });

  if (!user) {
    return NextResponse.json({ announcement: null });
  }

  let announcement = null;

  // 1. Buscar en Ciudad
  if (user.cityId) {
    const city = await prisma.city.findUnique({
      where: { id: user.cityId },
      select: { announcement: true }
    });
    if (city?.announcement) announcement = city.announcement;
  }

  // 2. Si no hay en ciudad, buscar en Provincia
  if (!announcement && user.provinceId) {
    const province = await prisma.province.findUnique({
      where: { id: user.provinceId },
      select: { announcement: true }
    });
    if (province?.announcement) announcement = province.announcement;
  }

  return NextResponse.json({ announcement });
}

