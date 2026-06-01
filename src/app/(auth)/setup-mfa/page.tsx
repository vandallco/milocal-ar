import { requireAuth } from '@/lib/auth-helpers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import SetupMFA from './SetupMFA';

export default async function SetupMFAPage() {
  const session = await requireAuth();

  if (session.user.role !== 'MAYORISTA' && session.user.role !== 'ADMIN') {
    redirect('/');
  }

  // Consultar directamente el estado actual de la base de datos
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: { mfaEnabled: true, storeName: true }
  });

  return (
    <SetupMFA 
      userName={user?.storeName || session.user.name || 'Usuario'} 
      role={session.user.role as any} 
      initiallyEnabled={!!user?.mfaEnabled} 
    />
  );
}

