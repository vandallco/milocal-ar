import { redirect } from 'next/navigation';
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import TiendaEstadisticasView from './TiendaEstadisticasView';
import DashboardLayout from '@/components/shared/DashboardLayout';

export default async function TiendaEstadisticasPage() {
  const session = await requireRole('MAYORISTA');
  const userId = session.user.id;

  // Buscar la página comercial del mayorista
  const page = await prisma.mayoristaPage.findUnique({
    where: { userId },
    include: {
      user: {
        select: { storeName: true }
      }
    }
  });

  if (!page) {
    redirect('/mayorista/tienda/editar');
  }

  // 1. Contador de seguidores actuales
  const followersCount = await prisma.pageFollower.count({
    where: { pageId: page.id }
  });

  // 2. Cantidad de ofertas activas
  const offersCount = await prisma.offer.count({
    where: { wholesalerId: userId, isActive: true }
  });

  // 3. Cantidad de pedidos recibidos
  const ordersCount = await prisma.order.count({
    where: { wholesalerId: userId }
  });

  // 4. Obtener eventos de visitas de los últimos 14 días
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const visitEvents = await prisma.analyticsEvent.findMany({
    where: {
      entityType: 'MayoristaPage',
      entityId: String(page.id),
      createdAt: { gte: fourteenDaysAgo }
    },
    select: {
      createdAt: true
    },
    orderBy: {
      createdAt: 'asc'
    }
  });

  // Agrupar visitas por día para el gráfico
  const visitsByDay: Record<string, number> = {};
  // Inicializar los últimos 7 días con 0
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
    visitsByDay[dateStr] = 0;
  }

  visitEvents.forEach(event => {
    const dateStr = new Date(event.createdAt).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
    if (visitsByDay[dateStr] !== undefined) {
      visitsByDay[dateStr]++;
    }
  });

  const chartDataVisits = Object.entries(visitsByDay).map(([day, count]) => ({
    name: day,
    visitas: count
  }));

  // 5. Ciudades de los seguidores
  const followers = await prisma.pageFollower.findMany({
    where: { pageId: page.id },
    include: {
      follower: {
        select: {
          city: true
        }
      }
    }
  });

  const cityDistribution: Record<string, number> = {};
  followers.forEach(f => {
    const city = f.follower.city || 'Desconocida';
    cityDistribution[city] = (cityDistribution[city] || 0) + 1;
  });

  const chartDataGeography = Object.entries(cityDistribution).map(([city, count]) => ({
    name: city,
    value: count
  }));

  // 6. Top ofertas con stock y precio para reporte
  const topOffers = await prisma.offer.findMany({
    where: { wholesalerId: userId, isActive: true },
    include: {
      product: {
        select: {
          name: true,
          category: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 5
  });

  // 7. Seguidores recientes (últimos 50, con datos del seguidor)
  const recentFollowers = await prisma.pageFollower.findMany({
    where: { pageId: page.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      follower: {
        select: {
          id: true,
          storeName: true,
          city: true,
          role: true,
          avgRating: true,
          totalSales: true,
        }
      }
    }
  });

  return (
    <DashboardLayout role="MAYORISTA" userName={session.user.name || page.user.storeName}>
      <TiendaEstadisticasView 
        stats={{
          visitCount: page.visitCount,
          followersCount,
          offersCount,
          ordersCount
        }}
        chartDataVisits={chartDataVisits}
        chartDataGeography={chartDataGeography}
        topOffers={JSON.parse(JSON.stringify(topOffers))}
        recentFollowers={JSON.parse(JSON.stringify(recentFollowers))}
      />
    </DashboardLayout>
  );
}

