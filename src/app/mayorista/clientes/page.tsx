import { getWholesalerClients } from "@/app/actions/mayorista-action";
import ClientsView from "./ClientsView";
import { serialize } from "@/lib/serialize";

export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  const clients = await getWholesalerClients();

  return (
    <ClientsView initialClients={serialize(clients)} />
  );
}

