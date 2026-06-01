import { redirect } from "next/navigation";
import DashboardLayout from "@/components/shared/DashboardLayout";
import { requireAuth } from "@/lib/auth-helpers";

export const metadata = {
  title: 'Mensajes �?" MiLocal.Ar' };

export default async function MensajesLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();

  return (
    <DashboardLayout role={session.user.role as any} userName={session.user.storeName || session.user.name || ''}>
      {children}
    </DashboardLayout>
  );
}

