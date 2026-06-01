import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/dal/catalog";
import OrderManagerView from "./OrderManagerView";

export default async function OrderManagerPage() {
  const session = await requireAuth();
  if (session.user.role !== 'MAYORISTA') redirect('/dashboard');

  const orders = await prisma.order.findMany({
      take: 25,
    where: { wholesalerId: session.user.id },
    include: {
      retailer: true,
      items: { include: { product: true } },
      reviews: true,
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
    orderBy: { createdAt: 'desc' } });

  const ordersWithFlags = orders.map(order => ({
    ...order,
    hasMyReview: order.reviews?.some((r: any) => r.reviewerId === session.user.id) || false }));

  return <OrderManagerView orders={JSON.parse(JSON.stringify(ordersWithFlags))} />;
}

