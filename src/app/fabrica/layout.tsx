import { requireRole } from "@/lib/auth-helpers";
import React from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mi Negocio - Fábrica',
  description: 'Auditoría y control industrial de mercado' 
};

export default async function FabricasLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('FABRICA');

  return (
    <DashboardLayout 
      role="FABRICA" 
      userName={session?.user?.name || 'Director Industrial'}
      isDemoMode={process.env.DEMO_MODE === 'true'}
    >
      {children}
    </DashboardLayout>

  );
}

