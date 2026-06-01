import { Resend } from 'resend';
import { prisma } from './prisma';
import { 
  orderConfirmationEmail, 
  newOrderNotificationEmail, 
  paymentReceivedEmail, 
  welcomeEmail 
} from './email-templates';

// Inicializar cliente Resend de forma segura (tolerante a la falta de API_KEY en desarrollo)
const resendApiKey = process.env.RESEND_API_KEY;
export const resend = resendApiKey ? new Resend(resendApiKey) : null;

interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

/**
 * Helper genérico para envío de correos usando Resend.
 * Cuenta con un bypass seguro para desarrollo si no se dispone de credenciales.
 */
export async function sendEmail({ to, subject, html, from }: EmailPayload) {
  const fromAddress = from || process.env.RESEND_FROM_EMAIL || 'MiLocal.ar <noreply@milocal.ar>';
  
  try {
    if (!resend) {
      console.log(`[EMAIL_MOCK] Simulando envío de correo:
        De: ${fromAddress}
        Para: ${Array.isArray(to) ? to.join(', ') : to}
        Asunto: ${subject}
      `);
      return { id: 'mock-email-id' };
    }

    const recipientList = Array.isArray(to) ? to : [to];
    // Asegurar que no se envíe a direcciones dummy en producción
    const validRecipients = recipientList.filter(email => email && email.includes('@') && !email.includes('example.com'));
    
    if (validRecipients.length === 0) {
      console.warn('[EMAIL_WARN] No hay destinatarios válidos para enviar el correo:', recipientList);
      return null;
    }

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: validRecipients,
      subject,
      html,
    });

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    // La falla al enviar un correo NO debe tumbar ni revertir la transacción de negocio
    console.error('[EMAIL_SEND_ERROR] Error al enviar email:', error);
    return null;
  }
}

/**
 * Envía las notificaciones de correo correspondientes a un pedido según su estado.
 */
export async function sendOrderEmails(orderId: string) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        retailer: {
          select: {
            email: true,
            storeName: true,
            whatsappNumber: true,
          },
        },
        wholesaler: {
          select: {
            email: true,
            storeName: true,
            whatsappNumber: true,
          },
        },
        offer: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      console.error(`[EMAIL_ORDER_ERROR] No se pudo enviar correos: Orden ${orderId} no encontrada.`);
      return;
    }

    const buyerEmail = order.retailer.email;
    const sellerEmail = order.wholesaler?.email;

    // 1. Notificaciones ante Pago Exitoso (PAID)
    if (order.status === 'PAID') {
      // Correo al minorista (Pago Acreditado)
      if (buyerEmail) {
        const mail = paymentReceivedEmail(order);
        await sendEmail({
          to: buyerEmail,
          subject: mail.subject,
          html: mail.html,
        });
      }

      // Correo al mayorista (Nueva venta recibida)
      if (sellerEmail) {
        const mail = newOrderNotificationEmail(order);
        await sendEmail({
          to: sellerEmail,
          subject: mail.subject,
          html: mail.html,
        });
      }
    } 
    
    // 2. Notificaciones ante Pedido Confirmado por Mayorista (CONFIRMED)
    else if (order.status === 'CONFIRMED') {
      // Correo al minorista (Venta Confirmada, preparando envío)
      if (buyerEmail) {
        const mail = orderConfirmationEmail(order);
        await sendEmail({
          to: buyerEmail,
          subject: mail.subject,
          html: mail.html,
        });
      }
    }
  } catch (error) {
    console.error('[EMAIL_ORDER_FATAL] Error en flujo de emails del pedido:', error);
  }
}

/**
 * Envía un correo de bienvenida tras el registro exitoso en la plataforma.
 */
export async function sendWelcomeEmail(user: { name: string; email: string; role: string }) {
  if (!user.email) return;
  try {
    const mail = welcomeEmail(user);
    await sendEmail({
      to: user.email,
      subject: mail.subject,
      html: mail.html,
    });
  } catch (err) {
    console.error('[EMAIL_WELCOME_ERROR] Error al enviar email de bienvenida:', err);
  }
}

