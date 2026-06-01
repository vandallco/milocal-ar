import { requireRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import PedidosClientView from "./PedidosClientView";
import { serialize } from "@/lib/serialize";

export const dynamic = 'force-dynamic';

export default async function PedidosMinoristaPage() {
  const session = await requireRole('MINORISTA');

  // Pedidos del minorista
  const orders = await prisma.order.findMany({
    take: 25,
    where: { retailerId: session.user.id },
    include: {
      wholesaler: true,
      reviews: true,
      items: { include: { product: true } },
      orderChat: {
        select: {
          messages: {
            where: { senderId: { not: session.user.id }, isRead: false },
            select: { id: true },
            take: 1
          }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const ordersWithFlags = orders.map(order => ({
    ...order,
    hasMyReview: order.reviews?.some((r: any) => r.reviewerId === session.user.id) || false
  }));

  // Reservas del minorista (unificadas en la misma vista de pedidos)
  const reservations = await prisma.order.findMany({
    where: { retailerId: session.user.id },
    include: {
      wholesaler: true,
      items: {
        include: {
          product: {
            include: { category: true }
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <PedidosClientView
      orders={JSON.parse(JSON.stringify(ordersWithFlags))}
      initialReservations={serialize(reservations)}
    />
  );
}

