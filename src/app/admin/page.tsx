import { requireRole } from "@/lib/auth-helpers";
import { getAdminDashboardData } from "@/lib/dal/catalog";
import ClientAdminView from "./ClientAdminView";
import { safeServerDataFetch } from "@/lib/server-resilience";

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await requireRole('ADMIN');

  const userId = session?.user?.id;

  const data = await safeServerDataFetch(
    async () => {
      return await getAdminDashboardData();
    },
    {
      revenueToday: 0, totalSalesToday: 0, ordersToday: 0, historicalRevenue: 0, historicalGMV: 0,
      totalOrdersAllTime: 0, mrr: 0, salesLast7Days: [], usersByRole: [], recentUsers: [],
      totalUsers: 0, topCities: [], topProducts: [], topWholesalers: [], provinces: [],
      inactiveWholesalers: [], openDisputes: [], openDisputesCount: 0, inactiveWholesalersCount: 0,
      pendingVerifications: [], pendingVerificationsCount: 0, globalCategories: [], globalConfigs: {}, recentLogs: [], systemErrorsCount: 0, lowWallets: []
    },
    { path: "/admin", userId }
  );

  return (
    <ClientAdminView data={data} />
  );
}

