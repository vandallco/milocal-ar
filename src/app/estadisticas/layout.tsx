import { requireAuth } from "@/lib/auth-helpers";
import React from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Estadísticas - MiLocal.Ar',
  description: 'Panel de análisis' 
};

export default async function EstadisticasLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth();
  const userRole = session.user.role as 'ADMIN' | 'MAYORISTA' | 'MINORISTA' | 'FABRICA';

  return (
    <DashboardLayout 
      role={userRole} 
      userName={session?.user?.name || 'Usuario'}
      isDemoMode={process.env.DEMO_MODE === 'true'}
    >
      {children}
    </DashboardLayout>

  );
}

