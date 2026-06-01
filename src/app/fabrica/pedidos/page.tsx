import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-helpers";
import { getReceivedOrders } from '@/app/actions/fabrica-action';
import ReceivedOrdersView from '../estadisticas/ReceivedOrdersView';

export default async function PedidosRecibidosPage() {
  const session = await requireAuth();
  if (session.user.role !== 'FABRICA') redirect('/dashboard');

  const factoryId = session.user.id;
  const ordersResponse = await getReceivedOrders();
  const orders = ordersResponse.success ? ordersResponse.data : [];

  return (
    <ReceivedOrdersView 
      orders={JSON.parse(JSON.stringify(orders))}
    />
  );
}

