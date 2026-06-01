import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getWholesaleCatalogForRetailer, prisma } from "@/lib/dal/catalog";
import ClientKioscoView from "./ClientKioscoView";
import { requireAuth } from "@/lib/auth-helpers";
import { safeServerDataFetch } from "@/lib/server-resilience";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mi Tienda | MiLocal.Ar",
  description: "Explorá el catálogo mayorista y gestioná tus compras."
};

export const dynamic = 'force-dynamic';

export default async function KioscoServerControl() {
  const session = await requireAuth();
  const userId = session.user.id;

  // 2. Obtención de Datos Resiliente
  const pageData = await safeServerDataFetch(
    async () => {
      const { getActiveDeals, getTodayCategory, getTomorrowCategory } = await import("@/app/actions/flash-deals");
      
      const [userProfile, inventoryRes, activeDealsRes, todayCategoryRes, tomorrowCategoryName] = await Promise.all([
        prisma.userProfile.findUnique({
          where: { id: userId },
          select: { latitude: true, longitude: true, city: true }
        }),
        getWholesaleCatalogForRetailer(userId).catch(() => ({ data: [] })),
        getActiveDeals().catch(() => ({ success: false, deals: [] })),
        getTodayCategory().catch(() => ({ success: false, category: null })),
        getTomorrowCategory().catch(() => null), // FIX-20-03: categoría de mañana desde el servidor
      ]);

      return {
        userProfile,
        inventoryData: (inventoryRes as any)?.data || [],
        flashDeals: activeDealsRes.success ? activeDealsRes.deals : [],
        todayCategory: todayCategoryRes.success ? todayCategoryRes.category : null,
        tomorrowCategoryName: tomorrowCategoryName ?? null,
      };
    },
    {
      userProfile: null,
      inventoryData: [],
      flashDeals: [],
      todayCategory: null,
      tomorrowCategoryName: null,
    },
    { path: "/minorista", userId }
  );

  return (
    <Suspense fallback={<div className="p-20 text-center animate-pulse">Cargando tu tienda...</div>}>
      <ClientKioscoView 
         inventoryData={pageData.inventoryData}
         flashDeals={pageData.flashDeals}
         todayCategory={pageData.todayCategory}
         tomorrowCategoryName={pageData.tomorrowCategoryName}
         userSession={session?.user || {}}
         userCoords={pageData.userProfile ? { lat: Number(pageData.userProfile.latitude), lng: Number(pageData.userProfile.longitude) } : null}
      />
    </Suspense>
  );
}


