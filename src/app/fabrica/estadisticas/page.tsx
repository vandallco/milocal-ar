import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-helpers";
import { getWholesaleClients, getProductionBatches, getReceivedOrders } from '@/app/actions/fabrica-action';
import { getFactoryRegionAnalytics } from '@/app/actions/fabrica-analytics';
import FabricaAnalyticsView from './FabricaAnalyticsView';
import { serialize } from '@/lib/serialize';

export const dynamic = 'force-dynamic';

export default async function AnaliticasPage() {
  const session = await requireAuth();
  if (session.user.role !== 'FABRICA') redirect('/dashboard');

  const factoryId = session.user.id;

  // Real fetch for top distributors and all clients
  const clientsRes = await getWholesaleClients();
  const dataClients = clientsRes.success && clientsRes.data ? clientsRes.data : [];
  const topDistributors = [...dataClients].sort((a: any, b: any) => b.totalPurchased - a.totalPurchased).slice(0, 5);

  // Fetch received orders
  const ordersRes = await getReceivedOrders();
  const receivedOrders = ordersRes.success ? ordersRes.data : [];

  // Fetch Regional Analytics
  const regionRes = await getFactoryRegionAnalytics();
  const regionData = regionRes.success ? regionRes.data : { provinces: [], cities: [] };

  // Production efficiency calculation (mocked/simplified logic)
  const batchesRes = await getProductionBatches();

  const batchesData = batchesRes.success && batchesRes.data ? batchesRes.data : [];
  const totalUnitsProduced = batchesData.filter((b: any) => b.status === 'COMPLETED').reduce((acc: number, b: any) => acc + b.quantity, 0);

  const data = {
    monthlyVolume: [],
    topDistributors: serialize(topDistributors),
    allClients: serialize(dataClients),
    receivedOrders: serialize(receivedOrders),
    regionAnalytics: serialize(regionData),
    productionEfficiency: 92, // Mocked for now
    totalUnitsProduced
  };

  return (
    <FabricaAnalyticsView data={data} />
  );
}

