import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import OrderDetailClientView from "./OrderDetailClientView";

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const session = await requireAuth();

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      wholesaler: true,
      items: {
        include: {
          product: true
        }
      }
    }
  });

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
        <h1 className="text-2xl font-black text-slate-900 uppercase italic">Pedido no encontrado</h1>
        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-4">El enlace podr�a ser inv�lido o el pedido fue eliminado.</p>
      </div>
    );
  }

  // Verificar pertenencia (Security)
  if (order.retailerId !== session.user.id && session.user.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
        <h1 className="text-2xl font-black text-slate-900 uppercase italic">Acceso Denegado</h1>
      </div>
    );
  }

  return <OrderDetailClientView order={JSON.parse(JSON.stringify(order))} />;
}
