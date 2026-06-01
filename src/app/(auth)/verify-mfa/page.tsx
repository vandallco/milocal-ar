import { requireAuth } from '@/lib/auth-helpers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import VerifyMFA from './VerifyMFA';

export default async function VerifyMFAPage() {
  const session = await requireAuth();

  // Consultar directamente el estado actual en la DB
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: { mfaEnabled: true, storeName: true }
  });

  // Si no tiene MFA habilitado en base de datos, no tiene sentido verificarlo
  if (!user?.mfaEnabled) {
    redirect('/');
  }

  return (
    <VerifyMFA 
      userName={user.storeName} 
      role={session.user.role as any} 
    />
  );
}

