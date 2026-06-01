import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-helpers";
import { getMyProducts } from "@/lib/dal/catalog";
import CatalogoFabricaView from "./CatalogoFabricaView";

export const metadata = {
  title: "Catálogo de Productos | MiLocal.Ar Fábrica",
  description: "Gestioná tu catálogo de productos en el marketplace B2B de Argentina." };

export default async function CatalogoPage() {
  const session = await requireAuth();
  if (session.user.role !== 'FABRICA') redirect('/dashboard');

  const factoryId = session.user.id;

  const result = await getMyProducts({
    userId: factoryId,
    role: "FABRICA",
    take: 25
  });

  const serialized = result.data.map((p: any) => ({
    ...p,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt }));

  return <CatalogoFabricaView initialProducts={serialized} initialHasMore={result.hasMore} initialNextCursor={result.nextCursor} />;
}

