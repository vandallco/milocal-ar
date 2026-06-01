import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from '@/lib/dal/catalog';
import { isWhatsAppConfigured } from '@/lib/whatsapp';
import MensajesClientView from './MensajesClientView';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Mensajes �?" MiLocal.Ar',
  description: 'Configuracion de notificaciones' };

export default async function MensajesPage() {
  const session = await requireAuth();

  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: {
      whatsappNumber: true,
      storeName: true,
      role: true,
      metadata: true }
  });

  const whatsappEnabled = isWhatsAppConfigured();

  return (
    <MensajesClientView
      user={user ? {
        whatsappNumber: user.whatsappNumber,
        storeName: user.storeName,
        role: user.role,
        metadata: user.metadata as Record<string, any> } : null}
      whatsappEnabled={whatsappEnabled}
    />
  );
}

