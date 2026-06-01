import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import { calculateRestockNeeds } from "@/app/actions/restock-planner";
import PurchasePlannerView from "./PurchasePlannerView";
import { serialize } from "@/lib/serialize";

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Planificador de Compras �?" MiLocal.Ar' };

export default async function ListaComprasPage() {
  const session = await requireAuth();
  if (session.user.role !== 'MAYORISTA') redirect('/dashboard');

  const wholesalerId = session.user.id;
  
  // Safe fetch con fallback vacío para demo
  let items: any[] = [];
  try {
    const restockRes = await calculateRestockNeeds(wholesalerId);
    items = (restockRes.success && restockRes.data) ? restockRes.data : [];
  } catch (e) {
    items = [];
  }

  return (
    <PurchasePlannerView initialItems={serialize(items)} />
  );
}

