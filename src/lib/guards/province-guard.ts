import { prisma } from '@/lib/dal/catalog';

export async function checkProvinceActive(userId: string) {
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: {
      role: true,
      storeName: true,
      province: {
        select: {
          id: true,
          name: true,
          active: true
        }
      }
    }
  });

  if (!user) return { active: false, error: 'User not found' };
  
  // Si no tiene provincia asignada (ej: Admin), permitimos el paso
  if (!user.province) return { active: true, provinceName: 'N/A', role: user.role };

  return {
    active: user.province.active,
    provinceName: user.province.name,
    role: user.role
  };
}

