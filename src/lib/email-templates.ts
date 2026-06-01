import { getStatusLabel } from './order-status';

function baseTemplate(bodyHtml: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background-color: #f8fafc; }
        .container { max-width: 600px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05); }
        .header { background: linear-gradient(135deg, #FF5C39, #FF8C42); padding: 32px 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.05em; }
        .content { padding: 32px 24px; color: #334155; line-height: 1.6; }
        .footer { padding: 24px; text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #f1f5f9; background-color: #f8fafc; }
        .btn { display: inline-block; padding: 14px 28px; background-color: #FF5C39; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: bold; margin-top: 16px; transition: background-color 0.2s; text-align: center; }
        .table { width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #f1f5f9; border-radius: 8px; overflow: hidden; }
        .table td { padding: 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
        .table tr:last-child td { border-bottom: none; }
        .bold { font-weight: bold; color: #1e293b; }
        .text-right { text-align: right; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>MiLocal.ar</h1>
        </div>
        <div class="content">
          ${bodyHtml}
        </div>
        <div class="footer">
          <p><strong>MiLocal.ar</strong> �?" Flash Deals & Abastecimiento Mayorista Inteligente</p>
          <p>Este es un correo automático de notificación de la plataforma. Por favor, no lo respondas.</p>
        </div>
      </div>
    </body>
    </html>`;
}

export function orderConfirmationEmail(order: any): { subject: string; html: string } {
  const shortId = order.id.substring(0, 8).toUpperCase();
  return {
    subject: `Pedido confirmado #${shortId} �?" MiLocal.ar`,
    html: baseTemplate(`
      <h2 style="color: #1e293b; font-size: 20px; font-weight: 700; margin-top: 0;">¡Tu pedido fue confirmado!</h2>
      <p>Hola <strong>${order.retailer.storeName}</strong>,</p>
      <p>Tu pedido <strong>#${shortId}</strong> está siendo preparado por el vendedor <strong>${order.wholesaler.storeName}</strong>.</p>
      
      <table class="table">
        <tr>
          <td class="bold">Producto / Oferta</td>
          <td class="text-right">${order.offer?.product?.name || 'Oferta Especial'}</td>
        </tr>
        <tr>
          <td class="bold">Cantidad</td>
          <td class="text-right">x${order.quantity} unidades</td>
        </tr>
        {order.deliveryCost > 0 && (
          <tr>
            <td class="bold">Costo de envío</td>
            <td class="text-right">$${Number(order.deliveryCost).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
          </tr>
        )}
        <tr style="background-color: #f8fafc;">
          <td class="bold" style="font-size: 16px;">Total abonado</td>
          <td class="text-right bold" style="font-size: 16px; color: #FF5C39;">$${Number(order.totalAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
        </tr>
      </table>
      
      <p>Estado del pedido: <strong>${getStatusLabel(order.status)}</strong></p>
      <p>Método de entrega: <strong>${order.deliveryType === 'DOMICILIO' ? 'Envío a Domicilio' : 'Retiro en Local'}</strong></p>
      
      {order.deliveryType === 'DOMICILIO' && (
        <p>Dirección de envío: <strong>${order.shippingAddress || 'No especificada'}</strong></p>
      )}

      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/minorista/pedidos" class="btn">Ver mis pedidos</a>
      </div>
    `),
  };
}

export function newOrderNotificationEmail(order: any): { subject: string; html: string } {
  const shortId = order.id.substring(0, 8).toUpperCase();
  return {
    subject: `Nuevo pedido recibido #${shortId} �?" MiLocal.ar`,
    html: baseTemplate(`
      <h2 style="color: #1e293b; font-size: 20px; font-weight: 700; margin-top: 0;">¡Tenés una nueva venta para preparar!</h2>
      <p>Hola <strong>${order.wholesaler.storeName}</strong>,</p>
      <p>El cliente minorista <strong>${order.retailer.storeName}</strong> realizó un pedido:</p>
      
      <table class="table">
        <tr>
          <td class="bold">Producto / Oferta</td>
          <td class="text-right">${order.offer?.product?.name || 'Oferta Especial'}</td>
        </tr>
        <tr>
          <td class="bold">Cantidad a entregar</td>
          <td class="text-right">x${order.quantity} unidades</td>
        </tr>
        <tr style="background-color: #f8fafc;">
          <td class="bold" style="font-size: 16px;">Total de la venta</td>
          <td class="text-right bold" style="font-size: 16px; color: #FF5C39;">$${Number(order.totalAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
        </tr>
      </table>
      
      <p>Método de entrega: <strong>${order.deliveryType === 'DOMICILIO' ? 'Envío a Domicilio' : 'Retiro en Local'}</strong></p>
      
      {order.deliveryType === 'DOMICILIO' ? (
        <p>Entregar en dirección: <strong>${order.shippingAddress || 'No especificada'}</strong></p>
      ) : (
        <p>El cliente retirará el pedido en tu local comercial.</p>
      )}

      ${order.notes ? `<p style="background-color: #f8fafc; padding: 12px; border-radius: 8px; border-left: 4px solid #FF5C39; font-size: 13px;"><strong>Notas del cliente:</strong> ${order.notes}</p>` : ''}
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/mayorista/pedidos" class="btn">Ver en mi Panel de Pedidos</a>
      </div>
    `),
  };
}

export function paymentReceivedEmail(order: any): { subject: string; html: string } {
  const shortId = order.id.substring(0, 8).toUpperCase();
  return {
    subject: `Pago acreditado �?" Pedido #${shortId}`,
    html: baseTemplate(`
      <h2 style="color: #1e293b; font-size: 20px; font-weight: 700; margin-top: 0;">¡Tu pago fue acreditado con éxito!</h2>
      <p>Hola <strong>${order.retailer.storeName}</strong>,</p>
      <p>Confirmamos la acreditación de tu pago de <strong>$${Number(order.totalAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</strong> para el pedido <strong>#${shortId}</strong>.</p>
      <p>El vendedor <strong>${order.wholesaler.storeName}</strong> ya fue notificado y se encuentra preparando la mercadería.</p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/minorista/pedidos" class="btn">Ver Estado del Pedido</a>
      </div>
    `),
  };
}

export function welcomeEmail(user: { name: string; email: string; role: string }): { subject: string; html: string } {
  const isMayorista = user.role === 'MAYORISTA';
  return {
    subject: `¡Bienvenido a MiLocal.ar, ${user.name}!`,
    html: baseTemplate(`
      <h2 style="color: #1e293b; font-size: 20px; font-weight: 700; margin-top: 0;">¡Hola ${user.name}! Te damos la bienvenida.</h2>
      <p>Tu cuenta comercial de <strong>${isMayorista ? 'Mayorista / Distribuidor' : 'Minorista / Kiosco / Almacén'}</strong> ya se encuentra lista y activa en la plataforma.</p>
      
      <p>${isMayorista 
        ? 'A partir de ahora podés crear ofertas relámpago con geolocalización, cargar tu catálogo de productos y llegar en tiempo real a miles de minoristas de tu zona.' 
        : 'Ya podés empezar a explorar ofertas relámpago exclusivas, armar tu carrito de compras y abastecer tu negocio de forma inteligente, directo desde fábricas y mayoristas.'}
      </p>
      
      <div style="text-align: center;">
        <a href="${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}${isMayorista ? '/mayorista' : '/minorista'}" class="btn">
          ${isMayorista ? 'Ir a mi Panel de Control' : 'Explorar Ofertas Activas'}
        </a>
      </div>
      
      <p style="margin-top: 24px; color: #64748b; font-size: 13px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
        <strong>Tip para tu negocio:</strong> ${isMayorista 
          ? 'Las ofertas publicadas con descuentos reales atraen hasta un 40% más de minoristas en las primeras 24 horas.' 
          : 'Activá las notificaciones para enterarte antes que nadie de las ofertas flash de mayoristas cercanos.'
        }
      </p>
    `),
  };
}

