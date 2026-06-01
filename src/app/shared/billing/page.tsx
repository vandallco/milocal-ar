import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import BillingView from "./BillingView";
import { prisma } from "@/lib/dal/catalog";

export default async function BillingServerPage() {
  const session = await requireAuth();

  // Obtenemos el perfil completo para pasárselo al BillingView
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id }
  });

  if (!user) {
    redirect("/login");
  }

  // Serializamos el usuario para el componente de cliente
  const serializedUser = JSON.parse(JSON.stringify(user));

  return (
    <BillingView user={serializedUser} />
  );
}

