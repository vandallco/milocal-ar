import { requireRole } from "@/lib/auth-helpers";
import React from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';
import MoreOptionsSheet from '@/components/shared/MoreOptionsSheet';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mi Negocio - Minorista',
  description: 'Portal de compras para minoristas' 
};

export default async function MinoristaLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('MINORISTA');

  return (
    <DashboardLayout 
      role="MINORISTA" 
      userName={session?.user?.name || 'Minorista'} 
      userCity={session?.user?.city}
      isDemoMode={process.env.DEMO_MODE === 'true'}
    >
      {children}
      <MoreOptionsSheet />
    </DashboardLayout>

  );
}

