'use server';

import { prisma } from '@/lib/dal/catalog';
import { revalidatePath } from 'next/cache';
import { createNotification } from './notifications';
import { requireAuth } from '@/lib/auth-helpers';
import { z } from 'zod';

import { MessageType, ConversationType } from "@prisma/client";
import { logFromSession } from "@/lib/activity-logger";
import { ANTI_LEAK_REGEX } from "@/lib/moderation-validation";

/**
 * MiLocal.Ar �?" Chat Server Actions
 * v12.0: Limpieza de dead code y corrección de encoding
 */



function applyAntiLeakFilter(content: string) {
  let isSuspicious = false;
  ANTI_LEAK_REGEX.forEach(regex => {
    if (regex.test(content)) isSuspicious = true;
  });
  
  if (isSuspicious) {
    throw new Error("No está permitido compartir datos de contacto o redes sociales por chat para garantizar la seguridad de la transacción.");
  }
  return content.replace(/<[^>]*>/g, '').trim();
}

const MessageSchema = z.object({
  content: z
    .string()
    .min(1, "El mensaje no puede estar vacío")
    .max(2000, "El mensaje no puede superar 2000 caracteres")
    .transform(applyAntiLeakFilter),
  orderId: z.string().min(1),
});

const PreSaleSchema = z.object({
  sellerId: z.string().min(1),
  productId: z.string().min(1),
  content: z
    .string()
    .min(1)
    .max(2000)
    .transform(applyAntiLeakFilter),
});

/**
 * Enviar mensaje vinculado a un pedido (IDOR Safe)
 */
export async function sendOrderMessage(orderId: string, content: string) {
  const session = await requireAuth();
  const senderId = session.user.id;

  try {
    const validated = MessageSchema.parse({ orderId, content });

    const order = await prisma.order.findUnique({
      where: { id: validated.orderId },
      select: { retailerId: true, wholesalerId: true }
    });

    if (!order || (senderId !== order.retailerId && senderId !== order.wholesalerId)) {
       throw new Error("No tienes permisos para chatear en este pedido.");
    }

    const chat = await prisma.orderChat.upsert({
      where: { orderId: validated.orderId },
      update: {},
      create: { orderId: validated.orderId }
    });

    // FIX-19g: Validar estado del chat
    if (chat.status === 'CLOSED') {
      throw new Error("El chat está cerrado.");
    }
    if (chat.status === 'CLOSED_FOR_VENDOR' && senderId === order.wholesalerId) {
      throw new Error("El chat está cerrado para el vendedor (entrega confirmada).");
    }

    const message = await prisma.orderChatMessage.create({
      data: {
        chatId: chat.id,
        senderId,
        content: validated.content,
        type: 'TEXT'
      }
    });

    const recipientId = senderId === order.retailerId ? order.wholesalerId : order.retailerId;
    await createNotification({
      userId: recipientId!,
      type: 'NEW_MESSAGE',
      title: '🔔 Nuevo mensaje de chat',
      message: `Recibiste un mensaje sobre el pedido #${validated.orderId.slice(0,8)}`,
      actionUrl: `/mensajes`
    });

    revalidatePath(`/dashboard/pedidos/${validated.orderId}`);
    return { success: true, message };
  } catch (error: any) {
    return { success: false, error: error.message || 'No se pudo enviar el mensaje' };
  }
}

/**
 * Obtener historial de chat de un pedido
 */
export async function getOrderMessages(orderId: string) {
  const session = await requireAuth();
  const validId = z.string().min(1).parse(orderId);

  const order = await prisma.order.findUnique({
    where: { id: validId },
    select: { retailerId: true, wholesalerId: true, orderChat: { select: { id: true, status: true } } }
  });

  if (!order || (session.user.id !== order.retailerId && session.user.id !== order.wholesalerId)) {
    throw new Error("No tienes permisos para ver estos mensajes.");
  }

  const chat = await prisma.orderChat.findUnique({
    where: { orderId: validId },
    include: {
      messages: {
        take: 100,
        orderBy: { createdAt: 'asc' } as any
      }
    }
  });

  return {
    messages: chat?.messages || [],
    status: chat?.status || 'OPEN'
  };
}

/**
 * Iniciar consulta de pre-venta (IDOR Safe)
 */
export async function sendPreSaleInquiry(data: {
  sellerId: string;
  productId: string;
  content: string;
}) {
  const session = await requireAuth();
  const buyerId = session.user.id;

  try {
    const validated = PreSaleSchema.parse(data);

    let chat = await prisma.preSaleChat.findFirst({
      where: {
        buyerId,
        sellerId: validated.sellerId,
        productId: validated.productId,
        status: 'OPEN'
      }
    });

    if (!chat) {
      chat = await prisma.preSaleChat.create({
        data: {
          buyerId,
          sellerId: validated.sellerId,
          productId: validated.productId,
        }
      });
    }

    await prisma.preSaleChatMessage.create({
      data: {
        chatId: chat.id,
        senderId: buyerId,
        content: validated.content
      }
    });

    await createNotification({
      userId: validated.sellerId,
      type: 'NEW_MESSAGE',
      title: '�Y"� Nueva consulta de preventa',
      message: `Un minorista ha preguntado sobre un producto.`,
      actionUrl: `/mensajes`
    });

    await prisma.preSaleChat.update({
      where: { id: chat.id },
      data: { messageCount: { increment: 1 } }
    });

    revalidatePath('/mensajes');
    return { success: true, chatId: chat.id };
  } catch (error: any) {
    return { success: false, error: error.message || 'No se pudo enviar la consulta' };
  }
}

/**
 * Obtener todas las conversaciones del usuario (IDOR Safe)
 */
export async function getMyConversations() {
  const session = await requireAuth();
  const userId = session.user.id;

  const [orderChats, preSaleChats] = await Promise.all([
    prisma.orderChat.findMany({
      take: 100,
      where: {
        OR: [
          { order: { retailerId: userId } },
          { order: { wholesalerId: userId } }
        ]
      },
      include: {
        order: {
          select: { id: true, status: true, totalAmount: true }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    }),
    prisma.preSaleChat.findMany({
      take: 100,
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }]
      },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    })
  ]);

  const productIds = Array.from(new Set(preSaleChats.map(c => c.productId)));
  const products = await prisma.masterProduct.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, images: true }
  });

  const enrichedPreSaleChats = preSaleChats.map(chat => ({
    ...chat,
    product: products.find(p => p.id === chat.productId) || { name: 'Producto no encontrado', images: [] }
  }));

  return { orderChats, preSaleChats: enrichedPreSaleChats };
}

/**
 * Obtener mensajes de una consulta preventa específica
 */
export async function getPreSaleMessages(chatId: string) {
  const session = await requireAuth();
  const userId = session.user.id;

  const chat = await prisma.preSaleChat.findUnique({
    where: { id: chatId },
    select: { buyerId: true, sellerId: true }
  });

  if (!chat || (userId !== chat.buyerId && userId !== chat.sellerId)) {
    throw new Error("No tienes permiso para ver esta conversación.");
  }

  return await prisma.preSaleChatMessage.findMany({
    where: { chatId },
    orderBy: { createdAt: 'asc' }
  });
}

/**
 * Enviar mensaje en una consulta preventa existente
 */
export async function sendPreSaleMessage(chatId: string, content: string) {
  const session = await requireAuth();
  const senderId = session.user.id;

  try {
    const chat = await prisma.preSaleChat.findUnique({
      where: { id: chatId },
      select: { buyerId: true, sellerId: true, productId: true }
    });

    if (!chat || (senderId !== chat.buyerId && senderId !== chat.sellerId)) {
      throw new Error("No tienes permiso.");
    }

    const filteredContent = applyAntiLeakFilter(content);

    const message = await prisma.preSaleChatMessage.create({
      data: {
        chatId,
        senderId,
        content: filteredContent
      }
    });

    const recipientId = senderId === chat.buyerId ? chat.sellerId : chat.buyerId;
    await createNotification({
      userId: recipientId,
      type: 'NEW_MESSAGE',
      title: '�Y-�️ Respuesta a consulta',
      message: `Recibiste un mensaje en tu consulta de producto.`,
      actionUrl: `/mensajes`
    });

    await prisma.preSaleChat.update({
      where: { id: chatId },
      data: { messageCount: { increment: 1 } }
    });

    revalidatePath('/mensajes');
    return { success: true, message };
  } catch (error: any) {
    return { success: false, error: 'Error al enviar mensaje' };
  }
}

// =============================================
// AI ASSISTANT (MiLocal IA - REMOVIDO EN V2.0)
// =============================================

// =============================================
// B2B MESSENGER (Legacy Conversation Support)
// SECURED AGAINST IDOR
// =============================================

/**
 * Inicio de Conversación (IDOR Safe)
 */
export async function startConversation(otherUserId: string, type: ConversationType = 'GENERAL', orderId?: string) {
  const session = await requireAuth();
  try {
    // No permitirse hablar con uno mismo
    if (session.user.id === otherUserId) throw new Error("No puedes iniciar una conversación contigo mismo.");

    const existing = await prisma.conversation.findFirst({
      where: {
        AND: [
          { participants: { some: { id: session.user.id } } },
          { participants: { some: { id: otherUserId } } },
          { orderId: orderId || null }
        ]
      }
    });
    if (existing) return { success: true, conversationId: existing.id };

    const conversation = await prisma.conversation.create({
      data: {
        type,
        orderId,
        participants: { connect: [{ id: session.user.id }, { id: otherUserId }] }
      }
    });
    return { success: true, conversationId: conversation.id };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Enviar mensaje B2B (IDOR Safe)
 */
export async function sendB2BMessage(conversationId: string, content: string, type: MessageType = 'TEXT', metadata?: any) {
  const session = await requireAuth();
  try {
    // Verificación de propiedad (IDOR check)
    const conv = await prisma.conversation.findFirst({
      where: { id: conversationId, participants: { some: { id: session.user.id } } }
    });
    if (!conv) throw new Error("No tienes acceso a esta conversación.");

    const filteredContent = applyAntiLeakFilter(content);

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: session.user.id,
        content: filteredContent,
        type,
        metadata: metadata ? metadata : undefined
      }
    });

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    revalidatePath('/mensajes');
    return { success: true, data: JSON.parse(JSON.stringify(message)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Negociación de Precio (IDOR Safe)
 */
export async function proposePriceOffer(conversationId: string, orderId: string, amount: number, notes: string) {
  const session = await requireAuth();
  
  // Verificar que el usuario participa en la conversación
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, participants: { some: { id: session.user.id } } }
  });
  if (!conv) throw new Error("Acceso denegado.");

  const content = `OFERTA DE PRECIO: $${amount.toLocaleString('es-AR')}. ${notes}`;
  const metadata = { price: amount, orderId, status: 'PENDING' };

  const res = await sendB2BMessage(conversationId, content, 'PRICE_OFFER', metadata);
  
  logFromSession(session, 'PRICE_OFFER_SENT', {
    entity: 'Order',
    entityId: orderId,
    details: { amount, notes }
  });

  return res;
}

/**
 * Resolución de Oferta (IDOR Safe - Fixed 4th IDOR)
 */
export async function resolvePriceOffer(messageId: string, action: 'ACCEPT' | 'REJECT') {
  const session = await requireAuth();
  try {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: { conversation: { include: { participants: true } } }
    });
    
    if (!message || message.type !== 'PRICE_OFFER') throw new Error("Mensaje no válido");

    // IDOR Check: El usuario debe ser participante de la conversación
    const isParticipant = message.conversation?.participants.some(p => p.id === session.user.id);
    if (!isParticipant) throw new Error("No tienes permisos para resolver esta oferta.");

    const metadata = message.metadata as any;
    
    await prisma.message.update({
      where: { id: messageId },
      data: { metadata: { ...metadata, status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED' } }
    });

    if (action === 'ACCEPT' && metadata.orderId) {
      // Verificar que la orden pertenezca a la conversación (seguridad extra)
      if (message.conversation?.orderId !== metadata.orderId) throw new Error("Inconsistencia en la orden.");

      await prisma.order.update({
        where: { id: metadata.orderId },
        data: {
          totalAmount: metadata.price,
          platformCpaFee: metadata.price * 0.05 
        }
      });
      await sendB2BMessage(message.conversationId!, `ño. Oferta aceptada. El pedido ha sido actualizado a $${metadata.price.toLocaleString('es-AR')}.`, 'SYSTEM');
    } else {
      await sendB2BMessage(message.conversationId!, `ÑO Oferta rechazada.`, 'SYSTEM');
    }

    logFromSession(session, action === 'ACCEPT' ? 'PRICE_OFFER_ACCEPTED' : 'PRICE_OFFER_REJECTED', {
      entity: 'Order',
      entityId: metadata.orderId,
      details: { price: metadata.price, senderId: message.senderId }
    });

    revalidatePath('/mensajes');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Inbox (IDOR Safe)
 */
export async function getInbox() {
  const session = await requireAuth();
  try {
    const conversations = await prisma.conversation.findMany({
      take: 100,
      where: { participants: { some: { id: session.user.id } } },
      include: {
        participants: { select: { id: true, storeName: true, role: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        order: { select: { id: true, status: true, totalAmount: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    return { success: true, data: JSON.parse(JSON.stringify(conversations)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Mensajes de hilo (IDOR Safe)
 */
export async function getChatMessages(conversationId: string) {
  const session = await requireAuth();
  try {
    // IDOR Check: El usuario debe ser participante
    const conv = await prisma.conversation.findFirst({
      where: { id: conversationId, participants: { some: { id: session.user.id } } }
    });
    if (!conv) throw new Error("No autorizado para ver esta conversación.");

    const messages = await prisma.message.findMany({
      take: 25,
      where: { conversationId },
      orderBy: { createdAt: 'asc' }
    });
    return { success: true, data: JSON.parse(JSON.stringify(messages)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Marcar mensajes como leídos (IDOR Safe)
 */
export async function markMessagesAsRead(conversationId: string) {
  const session = await requireAuth();
  try {
    // IDOR Check
    const conv = await prisma.conversation.findFirst({
      where: { id: conversationId, participants: { some: { id: session.user.id } } }
    });
    if (!conv) return { success: false, error: "No autorizado" };

    await prisma.message.updateMany({
      where: { conversationId, senderId: { not: session.user.id }, isRead: false },
      data: { isRead: true }
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

