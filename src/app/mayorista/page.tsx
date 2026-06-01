import { getMayoristaDashboardStats } from "@/app/actions/mayorista-action";
import ClientMayoristaView from "./ClientMayoristaView";
import { safeServerDataFetch } from "@/lib/server-resilience";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel Mayorista | MiLocal.Ar",
  description: "Gestioná tus ventas, inventario y logística B2B."
};

export const dynamic = 'force-dynamic';

import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";

export default async function MayoristaPage() {
  const session = await requireAuth();
  const userId = session.user.id;

  const stats = await safeServerDataFetch(
    async () => {
      return await getMayoristaDashboardStats();
    },
    {
      profile: null,
      pendingOrders: 0,
      totalToday: 0,
      activeClientsCount: 0,
      inventoryAlerts: 0,
      receivedOffers: [],
      recentOrders: [],
      inventoryItems: [],
      offerAnalytics: {
        totalViews: 0,
        totalClicks: null,
        totalPurchases: 0,
        monthlyRevenue: 0,
        conversionRate: 0,
        bestOffer: null,
        bestOfferGrowth: null
      },
      activeOffersCount: 0,
      reservedUnits: 0,
      monthlyRevenue: 0,
      platformCommission: 0,
      offers: [],
      creditsBalance: 0
    },
    { path: "/mayorista", userId }
  );

  return (
    <ClientMayoristaView stats={stats} />
  );
}

