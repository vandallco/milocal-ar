import { requireRole } from "@/lib/auth-helpers";
import DashboardLayout from "@/components/shared/DashboardLayout";

export const metadata = {
  title: 'Activity Logs �?" MiLocal.Ar' 
};

export default async function AdminLogsLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('ADMIN');

  return (
    <DashboardLayout role={session.user.role as any} userName={session.user.storeName || session.user.name || ''}>
      {children}
    </DashboardLayout>
  );
}

