import { requireRole } from "@/lib/auth-helpers";
import { getFabricaDashboardStats } from '@/app/actions/fabrica-action';
import FabricaDashboardView from './FabricaDashboardView';
import { safeServerDataFetch } from '@/lib/server-resilience';

export const dynamic = 'force-dynamic';

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel de Fábrica | MiLocal.Ar",
  description: "Gestioná tu producción, stock y ventas a mayoristas."
};

export default async function FabricaPage() {
  const session = await requireRole('FABRICA');

  const factoryId = session.user.id;
  
  const stats = await safeServerDataFetch(
    async () => {
      const res = await getFabricaDashboardStats();
      if (!res.success || !res.stats) throw new Error("Fallo en API de Fábrica");
      return {
        profile: { province: res.stats.province },
        pendingOrders: res.stats.pendingOrdersCount,
        activeProvinces: 1, // Mock para v10 o calcular desde res.stats si está disponible
        monthlySales: res.stats.monthSales,
        activeProducts: res.stats.activeProductsCount
      };
    },
    {
      profile: { province: null },
      pendingOrders: 0,
      activeProvinces: 0,
      monthlySales: 0,
      activeProducts: 0
    },
    { path: "/fabrica", userId: factoryId }
  );

  return (
    <FabricaDashboardView 
      stats={stats}
      userName={session?.user?.name || "Operador de Fábrica"}
    />
  );
}

