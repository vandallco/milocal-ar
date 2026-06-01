import { requireAuth } from "@/lib/auth-helpers";
import DashboardLayout from '@/components/shared/DashboardLayout';

export default async function NotificacionesLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();

  return (
    <DashboardLayout 
      role={session.user.role as "ADMIN" | "FABRICA" | "MAYORISTA" | "MINORISTA"} 
      userName={session.user.role === 'MINORISTA' ? (session.user.storeName || undefined) : (session.user.name || undefined)}
    >
      {children}
    </DashboardLayout>
  );
}

