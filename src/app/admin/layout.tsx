import React from 'react';
import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth-helpers';
import DashboardLayout from '@/components/shared/DashboardLayout';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin - MiLocal.Ar',
  description: 'Panel de administración' };

export default async function AdminLayout({
  children }: {
  children: React.ReactNode;
}) {
  let session;
  try {
    session = await requireAuth();
  } catch (e) {
    redirect('/login');
  }

  // FIX-19: Guardia estricta de rol (Server-Side)
  if (session.user.role !== 'ADMIN') {
    redirect(`/${session.user.role.toLowerCase()}`);
  }

  return (
    <DashboardLayout 
      role="ADMIN" 
      userName={session?.user?.name || 'Administrador'}
      isDemoMode={process.env.DEMO_MODE === 'true'}
    >
      {children}
    </DashboardLayout>

  );
}

