import { requireRole } from "@/lib/auth-helpers";
import React from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';
import MoreOptionsSheet from '@/components/shared/MoreOptionsSheet';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mi Negocio - Mayorista',
  description: 'Portal de gestión para mayoristas y distribuidores' 
};

export default async function MayoristaLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole('MAYORISTA');

  return (
    <DashboardLayout 
      role="MAYORISTA" 
      userName={session?.user?.name || 'Mayorista'}
      isDemoMode={process.env.DEMO_MODE === 'true'}
    >
      {children}
      <MoreOptionsSheet />
    </DashboardLayout>

  );
}

