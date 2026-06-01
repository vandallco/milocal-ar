import DashboardLayout from "@/components/shared/DashboardLayout";
import { requireAuth } from "@/lib/auth-helpers";

export default async function MensajesLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();

  return (
    <DashboardLayout 
      role={session.user.role as "ADMIN" | "FABRICA" | "MAYORISTA" | "MINORISTA"} 
      userName={session.user.name || "Usuario"}
      isDemoMode={process.env.NEXT_PUBLIC_DEMO_MODE === 'true'}
    >
      {children}
    </DashboardLayout>

  );
}

