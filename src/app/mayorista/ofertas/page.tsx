import { prisma } from "@/lib/dal/catalog";
import { requireAuth } from "@/lib/auth-helpers";
import { safeServerDataFetch } from "@/lib/server-resilience";
import ClientOfertasView from "./ClientOfertasView";
import { Suspense } from "react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestor de Ofertas Relámpago | MiLocal.Ar",
  description: "Publicá ofertas por categoría del día y reservá slots PREMIUM destacados."
};

export const dynamic = 'force-dynamic';

export default async function MayoristaOfertasPage() {
  const session = await requireAuth();
  const userId = session.user.id;

  // Cargar datos del mayorista de forma resiliente
  const pageData = await safeServerDataFetch(
    async () => {
      const [deals, products, categories] = await Promise.all([
        prisma.flashDeal.findMany({
          where: { wholesalerId: userId },
          include: {
            product: true,
            adSlot: true,
            reservations: {
              include: {
                retailer: {
                  select: { storeName: true, whatsappNumber: true }
                }
              }
            }
          },
          orderBy: { createdAt: "desc" }
        }),
        prisma.masterProduct.findMany({
          where: { isActive: true },
          select: { id: true, name: true, brand: true, suggestedRetailPrice: true }
        }),
        prisma.category.findMany({
          select: { id: true, name: true }
        })
      ]);

      return { deals, products, categories };
    },
    {
      deals: [],
      products: [],
      categories: []
    },
    { path: "/mayorista/ofertas", userId }
  );

  return (
    <Suspense fallback={<div className="p-20 text-center animate-pulse">Cargando gestor de ofertas...</div>}>
      <ClientOfertasView 
        initialDeals={pageData.deals}
        products={pageData.products}
        categories={pageData.categories}
        wholesalerId={userId}
      />
    </Suspense>
  );
}

