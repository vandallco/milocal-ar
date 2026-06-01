import { requireAuth } from "@/lib/auth-helpers";
import { getMyConversations } from "@/app/actions/chat";
import MessageCenterClient from "./MessageCenterClient";
import { prisma } from "@/lib/dal/catalog";

export default async function MensajesPage() {
  const session = await requireAuth();

  const userId = session.user.id;

  let orderChats: any[] = [];
  let preSaleChats: any[] = [];
  let recentWhatsApp: any[] = [];
  
  try {
    const result = await getMyConversations();
    orderChats = result.orderChats || [];
    preSaleChats = result.preSaleChats || [];
  } catch (e) {
    console.error("Error loading conversations:", e);
  }

  // �sltimas conversaciones de WhatsApp salientes (solo para admins y mayoristas)
  try {
    const role = session.user.role;
    if (role === 'ADMIN' || role === 'MAYORISTA') {
      recentWhatsApp = await prisma.whatsAppMessageQueue.findMany({
        where: { status: { in: ['sent', 'COMPLETADO'] } },
        orderBy: { lastAttempt: 'desc' },
        take: 50,
        distinct: ['to'],
        select: {
          to: true,
          type: true,
          status: true,
          lastAttempt: true,
          body: true,
        }
      });
    }
  } catch (e) {
    console.error("Error loading WhatsApp conversations:", e);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <MessageCenterClient
        userId={userId}
        orderChats={JSON.parse(JSON.stringify(orderChats || []))}
        preSaleChats={JSON.parse(JSON.stringify(preSaleChats || []))}
        recentWhatsApp={JSON.parse(JSON.stringify(recentWhatsApp))}
      />
    </div>
  );
}

