// src/lib/whatsapp.ts
// Motor de Conexión con Meta Cloud API (WhatsApp Business) integrado con el Bot de WhatsApp de Costo Cero.

import { prisma } from '@/lib/dal/catalog';
import { resolveUserCity, calculateDistance, getOffersForUser } from '@/lib/geo';
import { resolveCountryForUser } from '@/lib/country-detection';
import { getCategoryEmoji } from '@/lib/category-utils';
import { isDemoMode } from '@/lib/demo-mode';
import { getDemoOfertas } from '@/lib/demo-seed';
import { normalizePhoneNumber, getWhatsAppLink } from '@/lib/whatsapp-utils';
import { getPhoneNumberIdForRecipient } from '@/lib/whatsapp-routing';

const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0';
const PHONE_NUMBER_ID  = process.env.WHATSAPP_PHONE_NUMBER_ID!;
const ACCESS_TOKEN     = process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN!;

// Re-exportar para compatibilidad con código de backend existente
export { normalizePhoneNumber, getWhatsAppLink };

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// FUNCIONES DE UTILIDAD E INTEGRACI�"N CON META Cloud API
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?

export function isWhatsAppConfigured(): boolean {
  return !!((process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN) && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export async function sendWhatsAppTextRaw(to: string, text: string) {
  const token = ACCESS_TOKEN;
  const phoneNumberId = getPhoneNumberIdForRecipient(to) || PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    console.log(`[WA-SIMULATOR] Texto a ${to}: ${text}`);
    return { success: true, simulated: true };
  }

  try {
    const response = await fetch(`${WHATSAPP_API_URL}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizePhoneNumber(to),
        type: 'text',
        text: { body: text }
      })
    });
    const data = response.ok ? await response.json() : null;
    const errorData = !response.ok ? await response.text() : null;
    return { success: response.ok, data, error: errorData };
  } catch (error: any) {
    return { success: false, error: error.message || error };
  }
}

export async function sendWhatsAppButtonsRaw(
  to: string,
  bodyText: string,
  buttons: { id: string; title: string }[],
) {
  const token = ACCESS_TOKEN;
  const phoneNumberId = getPhoneNumberIdForRecipient(to) || PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    console.log(`[WA-SIMULATOR] Botones a ${to}: ${bodyText} (Botones: ${JSON.stringify(buttons)})`);
    return { success: true, simulated: true };
  }

  const limitedButtons = buttons.slice(0, 3).map((b) => ({
    type: 'reply',
    reply: { id: b.id, title: b.title.slice(0, 20) },
  }));

  try {
    const response = await fetch(`${WHATSAPP_API_URL}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizePhoneNumber(to),
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: bodyText },
          action: { buttons: limitedButtons },
        },
      }),
    });
    const data = response.ok ? await response.json() : null;
    const errorData = !response.ok ? await response.text() : null;
    return { success: response.ok, data, error: errorData };
  } catch (error: any) {
    return { success: false, error: error.message || error };
  }
}

export async function sendWhatsAppText(to: string, text: string, priority: number = 5, bypassQueue: boolean = false) {
  if (!process.env.DATABASE_URL || bypassQueue) {
    return sendWhatsAppTextRaw(to, text);
  }
  try {
    const { enqueueWhatsAppMessage } = await import('@/lib/whatsapp-queue');
    await enqueueWhatsAppMessage({
      to,
      messageBody: text,
      messageType: 'text',
      priority: priority as any,
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error al encolar mensaje de texto:', error);
    return sendWhatsAppTextRaw(to, text);
  }
}

export async function sendWhatsAppButtons(
  to: string,
  bodyText: string,
  buttons: { id: string; title: string }[],
  priority: number = 5,
  bypassQueue: boolean = false
) {
  if (!process.env.DATABASE_URL || bypassQueue) {
    return sendWhatsAppButtonsRaw(to, bodyText, buttons);
  }
  try {
    const { enqueueWhatsAppMessage } = await import('@/lib/whatsapp-queue');
    await enqueueWhatsAppMessage({
      to,
      messageBody: bodyText,
      messageType: 'buttons',
      payload: buttons,
      priority: priority as any,
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error al encolar mensaje con botones:', error);
    return sendWhatsAppButtonsRaw(to, bodyText, buttons);
  }
}

// Helper para intentar buscar una página comercial mayorista activa por nombre o slug
async function tryFindMayoristaPage(from: string, text: string): Promise<boolean> {
  const normalized = text.toLowerCase().trim();
  
  // Evitar interceptar palabras reservadas o comandos
  const reservedKeywords = ['hola', 'hi', 'start', 'ayuda', 'help', 'registrarme', 'ciudad', 'reservar', 'confirm_', 'ofertas', 'inicio', 'reparto', 'gps:'];
  const isKeyword = reservedKeywords.some(kw => normalized.startsWith(kw));

  if (normalized.length >= 3 && !isKeyword) {
    const matchedPage = await prisma.mayoristaPage.findFirst({
      where: {
        isActive: true,
        OR: [
          { slug: { contains: normalized, mode: 'insensitive' } },
          {
            user: {
              role: 'MAYORISTA',
              storeName: { contains: normalized, mode: 'insensitive' }
            }
          }
        ]
      },
      include: {
        user: {
          select: { storeName: true, city: true, address: true }
        }
      }
    });

    if (matchedPage) {
      const url = `https://ofertar-one.vercel.app/mayorista/tienda/${matchedPage.slug}`;
      const msg = `�Y�� *Distribuidora Mayorista Encontrada*\n\n` +
        `�?� *Nombre:* ${matchedPage.user.storeName}\n` +
        `�?� *Ciudad:* ${matchedPage.user.city}\n` +
        `�?� *Dirección:* ${matchedPage.user.address || 'No provista'}\n` +
        `�?� *Pedido Mínimo:* ${matchedPage.pedidoMinimo ? `$${matchedPage.pedidoMinimo.toLocaleString('es-AR')}` : 'Sin mínimo'}\n\n` +
        `�Y'? *Entrá a su catálogo interactivo acá:*\n` +
        `${url}`;
      await sendWhatsAppText(from, msg);
      return true;
    }
  }
  return false;
}

export async function processWhatsAppMessage(from: string, text: string): Promise<void> {
  const normalized = text.toLowerCase().trim();
  const cleanPhone = normalizePhoneNumber(from);

  // Buscar si el usuario ya está registrado
  const user = await prisma.userProfile.findFirst({
    where: { whatsappNumber: cleanPhone },
    select: { id: true, role: true, cityId: true, city: true },
  });

  // Intentar resolver la búsqueda de la distribuidora mayorista
  const foundMayorista = await tryFindMayoristaPage(from, text);
  if (foundMayorista) {
    return;
  }

  const isDemo = await isDemoMode();
  const isAdmin = user?.role === 'ADMIN';

  if (isDemo && !isAdmin) {
    return handleDemoWhatsAppMessage(from, text, user);
  }

  // COMANDO: gps compartido
  if (normalized.startsWith('gps:')) {
    const coordsStr = normalized.replace('gps:', '').trim();
    const [latStr, lngStr] = coordsStr.split(',');
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      return handleGpsShared(from, user, lat, lng);
    }
  }

  // Si no está registrado y no es un saludo, indicarle que se registre
  if (!user && !['hola', 'hi', 'start', 'ayuda', 'help', 'registrarme'].includes(normalized)) {
    await sendWhatsAppText(
      from,
      `�s�️ Necesitás estar registrado para consultar ofertas.\n\n` +
      `�Y'? Registrate gratis acá: https://milocal.ar/register\n` +
      `Es rápido y solo te tomará 2 minutos.`
    );
    return;
  }

  // Mapeo de comandos estándar
  if (['hola', 'hi', 'start', 'inicio'].includes(normalized)) {
    return handleHola(from, user);
  }
  if (normalized === 'ayuda' || normalized === 'help') {
    return handleAyuda(from);
  }
  if (normalized === 'registrarme') {
    return handleRegistrarme(from);
  }
  if (normalized.startsWith('ciudad ')) {
    const cityName = text.substring(7).trim();
    return handleCiudadCommand(from, user, cityName);
  }
  if (normalized.startsWith('reservar ') || normalized.startsWith('reservar_')) {
    const target = normalized.replace(/^reservar[_ ]/, '').trim();
    return handleReservar(from, user, target);
  }
  if (normalized.startsWith('confirm_')) {
    const offerId = normalized.replace('confirm_', '').trim();
    return handleConfirmReservation(from, user, offerId);
  }

  // Consultas de ofertas con filtros
  if (normalized === 'ofertas') {
    return handleOfertas(from, user);
  }
  if (normalized === 'ofertas con reparto') {
    return handleOfertas(from, user, { delivery: true });
  }
  if (normalized === 'ofertas sin reparto') {
    return handleOfertas(from, user, { pickupOnly: true });
  }

  // Filtrar ofertas por categoría (ej: "ofertas bebidas")
  if (normalized.startsWith('ofertas ')) {
    const catSearch = normalized.replace('ofertas ', '').trim();
    const mappedCategory = matchCategory(catSearch);
    if (mappedCategory) {
      return handleOfertas(from, user, { category: mappedCategory });
    }
  }

  // Mensaje no reconocido: enviar menú interactivo
  await sendWhatsAppButtons(
    from,
    '🛒 *MiLocal.ar 📱 Ofertas Flash para Kioscos*\n\nNo entendí tu comando. ¿Qué deseas consultar hoy?',
    [
      { id: 'ofertas', title: '📋 Ver Ofertas' },
      { id: 'ofertas con reparto', title: '🚚 Con Reparto' },
      { id: 'ayuda', title: '🆘 Ayuda' },
    ]
  );
}

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// HANDLERS ESPECÍFICOS DEL BOT
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?

async function handleHola(from: string, user: any) {
  if (!user) {
    await sendWhatsAppText(
      from,
      `�Y'< ¡Hola! Bienvenido a *MiLocal.ar*, la plataforma de ofertas flash para kiosqueros del norte argentino.\n\n` +
      `�Y"� Aún no estás registrado con este número.\n\n` +
      `�Y'? Registrate gratis aquí para ver precios y reservar: https://milocal.ar/register\n\n` +
      `Una vez registrado, escribí *ofertas* para ver lo que tenemos hoy para vos.`
    );
  } else {
    await sendWhatsAppButtons(
      from,
      `�Y'< ¡Hola ${user.storeName || 'Kiosquero'}! Bienvenido de nuevo.\n\n` +
      `�Y"� Tu ciudad actual: *${user.city || 'Salta Capital'}*\n\n` +
      `¿Qué ofertas querés consultar hoy?`,
      [
        { id: 'ofertas', title: '�Y"< Ver Ofertas' },
        { id: 'ofertas con reparto', title: '�Yss Con Reparto' },
        { id: 'ayuda', title: '�Y?~ Ver Comandos' },
      ]
    );
  }
}

async function handleAyuda(from: string) {
  await sendWhatsAppText(
    from,
    `�Y?~ *Ayuda �?" Comandos de MiLocal.ar Bot*\n\n` +
    `�?� *hola* �?" Menú de inicio y estado.\n` +
    `�?� *ofertas* �?" Lista de ofertas del día cercanas.\n` +
    `�?� *ofertas [categoria]* �?" Filtra por categoría (bebidas, golosinas, tabaco, lacteos, limpieza, perfumeria, alimentos, otros).\n` +
    `�?� *ofertas con reparto* �?" Ofertas de mayoristas que entregan en tu zona.\n` +
    `�?� *ofertas sin reparto* �?" Ofertas para retirar directamente en depósito.\n` +
    `�?� *reservar [N]* �?" Reserva la oferta número N de la lista.\n` +
    `�?� *ciudad [nombre]* �?" Cambia tu ciudad de consulta (ej: *ciudad San Lorenzo*).\n` +
    `�?� *ayuda* �?" Muestra este menú.\n\n` +
    `�Y"� Además, podés *compartir tu ubicación GPS* en este chat para actualizar tu ciudad automáticamente.`
  );
}

async function handleRegistrarme(from: string) {
  await sendWhatsAppText(
    from,
    `�Y"� *Registro rápido en MiLocal.ar*\n\n` +
    `Registrarse es gratuito y toma menos de 2 minutos.\n\n` +
    `�Y'? Ingresá a: https://milocal.ar/register\n\n` +
    `¡Te esperamos!`
  );
}

async function handleCiudadCommand(from: string, user: any, cityName: string) {
  if (!user) return;
  const newCity = await resolveUserCity(user.id, { cityNameCommand: cityName });
  
  if (newCity) {
    await sendWhatsAppText(
      from,
      `ño. Tu ciudad de búsqueda ha sido actualizada a: *${newCity.name}*.\n` +
      `Las ofertas cercanas han sido actualizadas. Escribí *ofertas* para verlas.`
    );
  } else {
    await sendWhatsAppText(
      from,
      `ÑO No pudimos encontrar la ciudad "${cityName}" en nuestra zona de cobertura. Por favor probá con otra de Salta o alrededores.`
    );
  }
}

async function handleGpsShared(from: string, user: any, lat: number, lng: number) {
  if (!user) {
    // Si no está registrado, podemos guardarlo o detectarle país automáticamente
    const country = await resolveCountryForUser(from);
    await sendWhatsAppText(
      from,
      `�Y"� Recibimos tu ubicación. Detectamos que estás en *${country.name}*.\n` +
      `Para ver ofertas cercanas, primero registrate gratis en: https://milocal.ar/register`
    );
    return;
  }

  const resolvedCity = await resolveUserCity(user.id, { lat, lng });
  
  if (resolvedCity) {
    await sendWhatsAppText(
      from,
      `�Y"� Ubicación GPS procesada con éxito.\n` +
      `Tu ciudad actual es: *${resolvedCity.name}*.\n\n` +
      `Escribí *ofertas* para ver lo disponible en tu zona.`
    );
  } else {
    await sendWhatsAppText(
      from,
      `�Y"� Recibimos tu ubicación, pero estás fuera de nuestro radio de cobertura (65 km de Salta). Tu búsqueda se mantiene en: *${user.city || 'Salta Capital'}*.`
    );
  }
}

interface OfferFilter {
  category?: string;
  delivery?: boolean;
  pickupOnly?: boolean;
}

async function handleOfertas(from: string, user: any, filters?: OfferFilter) {
  if (!user) return;

  // Obtener ofertas geolocalizadas y ordenadas para el usuario
  const allOffers = await getOffersForUser(user.id);
  
  // Filtrar solo las que tienen activado el canal de whatsapp
  let filtered = allOffers.filter((o: any) => o.channels?.includes('whatsapp'));

  // Aplicar filtros adicionales
  if (filters?.category) {
    filtered = filtered.filter((o: any) =>
      o.product.category.name.toLowerCase().includes(filters.category!.toLowerCase())
    );
  }
  if (filters?.delivery) {
    filtered = filtered.filter((o: any) => o.hasDelivery === true);
  }
  if (filters?.pickupOnly) {
    filtered = filtered.filter((o: any) => o.hasDelivery === false);
  }

  if (filtered.length === 0) {
    let emptyMsg = `�Y"� No hay ofertas de WhatsApp disponibles en este momento para tu zona`;
    if (filters?.category) emptyMsg += ` en la categoría *${filters.category}*`;
    if (filters?.delivery) emptyMsg += ` con reparto a domicilio`;
    emptyMsg += `.\n\nVolvé a consultar más tarde o visitá la app en https://milocal.ar/minorista`;
    await sendWhatsAppText(from, emptyMsg);
    return;
  }

  // Tomar un máximo de 12 ofertas
  const maxOffers = Math.min(12, filtered.length);
  const selectedOffers = filtered.slice(0, maxOffers);

  let msg = `�Y"� *Ofertas Disponibles en ${user.city || 'tu zona'}* �Y"�\n`;
  if (filters?.category) msg += `�Y", Categoría: *${filters.category}*\n`;
  if (filters?.delivery) msg += `�Yss Con reparto a domicilio\n`;
  msg += `\n`;

  selectedOffers.forEach((o: any, index: number) => {
    const categoryName = o.product.category.name.toLowerCase();
    const emoji = getCategoryEmoji(categoryName);
    const price = Number(o.wholesalePrice).toLocaleString('es-AR');
    const minQty = o.product.minimumOrderQty || 1;
    const deliveryTag = o.hasDelivery ? `�Yss Envíos (${o.distance} km)` : `�Y"� Retiro`;

    msg +=
      `${emoji} *${index + 1}. ${o.product.name}*\n` +
      `�Y'� *$${price}* x unidad | Mín: ${minQty} uni.\n` +
      `�Y�� ${o.wholesaler.storeName} | ${deliveryTag}\n` +
      `�Y"- Ver más: https://milocal.ar/minorista/ofertas/${o.id}\n\n`;
  });

  // Guardar ID de las ofertas presentadas en una variable de cache o sesión si fuera necesario.
  // Por ahora las ofertas en pantalla coinciden con el orden devuelto.
  msg += `�?"\nEscribí *reservar N* para confirmar tu reserva (ej: *reservar 1*).`;

  if (filtered.length > 12) {
    msg += `\n\nHay más ofertas disponibles en la app. Visitá: https://milocal.ar/minorista?tab=whatsapp`;
  }

  // Validar longitud máxima de 3500 caracteres
  if (msg.length > 3500) {
    msg = msg.slice(0, 3400);
    const lastBlock = msg.lastIndexOf('\n\n');
    if (lastBlock > 1500) {
      msg = msg.slice(0, lastBlock);
    }
    msg += `\n\n... y más ofertas en la app: https://milocal.ar/minorista?tab=whatsapp`;
  }

  await sendWhatsAppText(from, msg);
}

async function handleReservar(from: string, user: any, target: string) {
  if (!user) return;

  const idx = parseInt(target, 10) - 1;

  // Obtener ofertas de whatsapp del usuario
  const allOffers = await getOffersForUser(user.id);
  const whatsappOffers = allOffers.filter((o: any) => o.channels?.includes('whatsapp'));

  if (isNaN(idx) || idx < 0 || idx >= whatsappOffers.length) {
    await sendWhatsAppText(
      from,
      `ÑO Índice inválido. Por favor escribí *reservar [número]* basándote en la lista de ofertas actuales (ej: *reservar 1*).`
    );
    return;
  }

  const offer = whatsappOffers[idx];
  const price = Number(offer.wholesalePrice).toLocaleString('es-AR');
  const minQty = offer.product.minimumOrderQty || 1;

  await sendWhatsAppButtons(
    from,
    `�Y"< *Confirmación de Reserva*\n\n` +
    `¿Confirmás la reserva de:\n` +
    `*${offer.product.name}* (${minQty} unidades) por *$${price}* c/u?\n\n` +
    `Mayorista: ${offer.wholesaler.storeName}`,
    [
      { id: `confirm_${offer.id}`, title: 'ño. Confirmar' },
      { id: 'ofertas', title: 'ÑO Cancelar' },
    ]
  );
}

async function handleConfirmReservation(from: string, user: any, offerId: string) {
  if (!user) return;

  const offer = await prisma.offer.findFirst({
    where: { id: offerId, isActive: true },
    include: { product: true, wholesaler: true },
  });

  if (!offer) {
    await sendWhatsAppText(
      from,
      `ÑO Lo sentimos, esta oferta ya no está disponible o ha expirado. Escribí *ofertas* para ver las vigentes.`
    );
    return;
  }

  // 1. Verificar si ya tiene una reserva activa (0.8)
  const existingReservation = await prisma.order.findFirst({
    where: {
      retailerId: user.id,
      offerId: offer.id,
      status: { in: ['pending_minorista', 'pending_mayorista', 'confirmed'] }
    }
  });
  if (existingReservation) {
    await sendWhatsAppText(
      from,
      `ÑO Ya tenés una reserva activa para esta oferta. Estado actual: *${existingReservation.status}*.`
    );
    return;
  }

  // 2. Verificar stock disponible
  const minQty = offer.product.minimumOrderQty || 1;
  if (offer.stockQty < minQty) {
    await sendWhatsAppText(
      from,
      `ÑO Lo sentimos, no hay stock disponible suficiente para esta oferta (Stock: ${offer.stockQty}, Mínimo: ${minQty}).`
    );
    return;
  }

  try {
    const totalAmount = Number(offer.wholesalePrice) * minQty;

    // 3. Modificar stock y crear orden atómicamente
    const order = await prisma.$transaction(async (tx) => {
      const freshOffer = await tx.offer.findUnique({
        where: { id: offerId }
      });
      if (!freshOffer || freshOffer.stockQty < minQty) {
        throw new Error('Stock insuficiente al momento de confirmar.');
      }

      await tx.offer.update({
        where: { id: offerId },
        data: { stockQty: { decrement: minQty } }
      });

      return await tx.order.create({
        data: {
          retailerId: user.id,
          wholesalerId: offer.wholesalerId,
          offerId: offer.id,
          status: 'pending_mayorista',
          totalAmount,
          integrityHash: `wa_res_${Date.now()}_${user.id.slice(0, 4)}`,
          items: {
            create: [
              {
                productId: offer.productId,
                quantity: minQty,
                unitPrice: offer.wholesalePrice,
              },
            ],
          },
        },
      });
    });

    const formattedTotal = totalAmount.toLocaleString('es-AR');

    // Confirmación al minorista
    await sendWhatsAppText(
      from,
      `ño. *¡Reserva Realizada con �?xito!*\n\n` +
      `Código de reserva: *${order.id.slice(0, 8).toUpperCase()}*\n` +
      `Producto: *${offer.product.name}*\n` +
      `Cantidad: ${minQty} unidades\n` +
      `Total: *$${formattedTotal}*\n\n` +
      `Podés ver y gestionar tu reserva en la app: https://milocal.ar/minorista`
    );

    // Notificación al mayorista (si tiene whatsappNumber configurado)
    if (offer.wholesaler.whatsappNumber) {
      const msgMayorista = `�Y"" *Nueva Reserva Recibida (WhatsApp)* �Y""\n\n` +
        `El comercio *${user.storeName || 'Kiosco'}* ha reservado:\n` +
        `�?� ${offer.product.name} x ${minQty} unidades.\n` +
        `Total: *$${formattedTotal}*\n\n` +
        `Gestioná este pedido en tu panel: https://milocal.ar/mayorista/pedidos`;
      await sendWhatsAppText(offer.wholesaler.whatsappNumber, msgMayorista);
    }
  } catch (error: any) {
    console.error('Error al confirmar reserva en WhatsApp:', error);
    await sendWhatsAppText(
      from,
      `ÑO Ocurrió un error técnico al crear tu reserva: ${error.message}. Por favor intenta completarla ingresando directamente a la app: https://milocal.ar/minorista`
    );
  }
}

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// HELPERS MENORES
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?

function matchCategory(inputCategory: string): string | null {
  const normalized = inputCategory.toLowerCase();
  if (normalized.includes('bebida') || normalized.includes('gaseosa') || normalized.includes('alcohol')) return 'Bebidas';
  if (normalized.includes('golosina') || normalized.includes('snack') || normalized.includes('caramelo')) return 'Golosinas';
  if (normalized.includes('tabaco') || normalized.includes('cigarrillo')) return 'Kiosko y tabaquería';
  if (normalized.includes('lacteo') || normalized.includes('queso') || normalized.includes('leche')) return 'Lácteos';
  if (normalized.includes('limpieza') || normalized.includes('jabon') || normalized.includes('detergente')) return 'Limpieza';
  if (normalized.includes('perfumeria') || normalized.includes('cuidado') || normalized.includes('dove')) return 'Perfumería';
  if (normalized.includes('alimento') || normalized.includes('seco') || normalized.includes('arroz')) return 'Alimentos';
  if (normalized.includes('otro')) return 'Otros';
  return null;
}



/**
 * Envía un mensaje template de WhatsApp via Meta Cloud API.
 */
export async function sendWhatsAppMessageRaw(
  to: string,
  templateName: string,
  languageCode: string = 'es_AR',
  components: any[] = []
): Promise<{ success: boolean; data?: any; error?: any }> {
  const token = ACCESS_TOKEN;
  const phoneNumberId = getPhoneNumberIdForRecipient(to) || PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    console.log(`[WA-SIMULATOR] Plantilla "${templateName}" (${languageCode}) a ${to} con componentes:`, JSON.stringify(components, null, 2));
    return { success: true, data: { simulated: true } };
  }

  try {
    const response = await fetch(`${WHATSAPP_API_URL}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalizePhoneNumber(to),
        type: 'template',
        template: {
          name: templateName,
          language: { code: languageCode },
          components,
        },
      }),
    });
    const data = response.ok ? await response.json() : null;
    const errorData = !response.ok ? await response.text() : null;
    return { success: response.ok, data, error: errorData };
  } catch (error: any) {
    return { success: false, error: error.message || error };
  }
}

export async function sendWhatsAppMessage(
  to: string,
  templateName: string,
  languageCode: string = 'es_AR',
  components: any[] = [],
  priority: number = 5,
  bypassQueue: boolean = false
) {
  if (!process.env.DATABASE_URL || bypassQueue) {
    return sendWhatsAppMessageRaw(to, templateName, languageCode, components);
  }
  try {
    const { enqueueWhatsAppMessage } = await import('@/lib/whatsapp-queue');
    await enqueueWhatsAppMessage({
      to,
      messageBody: `Template: ${templateName}`,
      messageType: 'template',
      payload: { templateName, languageCode, components },
      priority: priority as any,
    });
    return { success: true };
  } catch (error: any) {
    console.error('Error al encolar mensaje de plantilla:', error);
    return sendWhatsAppMessageRaw(to, templateName, languageCode, components);
  }
}

async function handleDemoWhatsAppMessage(from: string, text: string, user: any) {
  const normalized = text.toLowerCase().trim();
  const cleanPhone = normalizePhoneNumber(from);

  // Intentar resolver la búsqueda de la distribuidora mayorista en demo
  const foundMayorista = await tryFindMayoristaPage(from, text);
  if (foundMayorista) {
    return;
  }

  // En modo demo, si el usuario no existe en la BD real, creamos un perfil simulado en memoria
  const demoUser = user || {
    id: 'demo-user-temp',
    storeName: 'Kiosco de Prueba',
    city: 'Salta Capital',
    role: 'MINORISTA'
  };

  // COMANDO: gps compartido
  if (normalized.startsWith('gps:')) {
    const coordsStr = normalized.replace('gps:', '').trim();
    const [latStr, lngStr] = coordsStr.split(',');
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      await sendWhatsAppText(
        from,
        `�Y"� [MODO DEMO] Ubicación GPS procesada con éxito.\n` +
        `Tu ciudad de búsqueda ha sido detectada como: *Salta Capital*.\n\n` +
        `Escribí *ofertas* para ver lo disponible en la demo.`
      );
      return;
    }
  }

  if (['hola', 'hi', 'start', 'inicio'].includes(normalized)) {
    await sendWhatsAppButtons(
      from,
      `�Y'< ¡Hola ${demoUser.storeName}! Estás probando el bot de *MiLocal.ar* en **Modo Demo**.\n\n` +
      `�Y"� Ciudad de consulta simulada: *${demoUser.city || 'Salta Capital'}*\n\n` +
      `¿Qué ofertas simuladas querés consultar hoy?`,
      [
        { id: 'ofertas', title: '�Y"< Ver Ofertas' },
        { id: 'ofertas con reparto', title: '�Yss Con Reparto' },
        { id: 'ayuda', title: '�Y?~ Ver Comandos' },
      ]
    );
    return;
  }

  if (normalized === 'ayuda' || normalized === 'help') {
    await sendWhatsAppText(
      from,
      `�Y?~ *Ayuda �?" Comandos de MiLocal.ar Bot (Modo Demo)*\n\n` +
      `�?� *hola* �?" Menú de inicio y estado demo.\n` +
      `�?� *ofertas* �?" Lista de ofertas simuladas.\n` +
      `�?� *ofertas [categoria]* �?" Filtra ofertas de demo (bebidas, golosinas, tabaco, lacteos, limpieza, perfumeria, alimentos).\n` +
      `�?� *ofertas con reparto* �?" Ofertas de demo con entrega.\n` +
      `�?� *ofertas sin reparto* �?" Ofertas para retirar en depósito.\n` +
      `�?� *reservar [N]* �?" Intenta reservar la oferta N de la lista (bloqueado en demo).\n` +
      `�?� *ciudad [nombre]* �?" Cambia la ciudad de consulta simulada.\n` +
      `�?� *ayuda* �?" Muestra este menú.`
    );
    return;
  }

  if (normalized === 'registrarme') {
    await sendWhatsAppText(
      from,
      `�Y"� *Registro rápido en MiLocal.ar*\n\n` +
      `El registro real está disponible en la app: https://milocal.ar/register\n\n` +
      `Para continuar probando el bot, podés usar cualquier comando.`
    );
    return;
  }

  if (normalized.startsWith('ciudad ')) {
    const cityName = text.substring(7).trim();
    await sendWhatsAppText(
      from,
      `ño. [MODO DEMO] Tu ciudad de búsqueda ha sido actualizada a: *${cityName}*.\n` +
      `Escribí *ofertas* para ver los productos simulados para esa zona.`
    );
    return;
  }

  // Bloquear reservas y confirmaciones
  if (normalized.startsWith('reservar ') || normalized.startsWith('reservar_') || normalized.startsWith('confirm_')) {
    await sendWhatsAppText(
      from,
      `�s�️ *Funcionalidad de Reserva en Modo Demo*\n\n` +
      `La confirmación y procesamiento de reservas reales no están disponibles durante el período de prueba.\n\n` +
      `�Ys? Esta funcionalidad y el débito de créditos se habilitarán en la Fase 4-5 con el lanzamiento oficial de la plataforma en producción.`
    );
    return;
  }

  // Ofertas simuladas
  if (normalized === 'ofertas' || normalized === 'ofertas con reparto' || normalized === 'ofertas sin reparto' || normalized.startsWith('ofertas ')) {
    let filters: OfferFilter = {};
    if (normalized === 'ofertas con reparto') filters.delivery = true;
    if (normalized === 'ofertas sin reparto') filters.pickupOnly = true;
    
    if (normalized.startsWith('ofertas ')) {
      const catSearch = normalized.replace('ofertas ', '').trim();
      const mappedCategory = matchCategory(catSearch);
      if (mappedCategory) {
        filters.category = mappedCategory;
      }
    }

    // Obtener ofertas de demo-seed
    const allDemoOffers = getDemoOfertas();
    let filtered = allDemoOffers.filter((o: any) => o.channels?.includes('whatsapp'));

    if (filters.category) {
      filtered = filtered.filter((o: any) =>
        o.product.category.name.toLowerCase().includes(filters.category!.toLowerCase())
      );
    }
    if (filters.delivery) {
      filtered = filtered.filter((o: any) => o.hasDelivery === true);
    }
    if (filters.pickupOnly) {
      filtered = filtered.filter((o: any) => o.hasDelivery === false);
    }

    if (filtered.length === 0) {
      let emptyMsg = `�Y"� [MODO DEMO] No hay ofertas simuladas disponibles`;
      if (filters.category) emptyMsg += ` en la categoría *${filters.category}*`;
      if (filters.delivery) emptyMsg += ` con reparto`;
      emptyMsg += `.\n\nEscribí *ofertas* para ver la lista completa.`;
      await sendWhatsAppText(from, emptyMsg);
      return;
    }

    const selectedOffers = filtered.slice(0, 10);
    let msg = `�Y"� *[DEMO] Ofertas Disponibles en ${demoUser.city || 'Salta Capital'}* �Y"�\n`;
    if (filters.category) msg += `�Y", Categoría: *${filters.category}*\n`;
    if (filters.delivery) msg += `�Yss Con reparto a domicilio\n`;
    msg += `\n`;

    selectedOffers.forEach((o: any, index: number) => {
      const categoryName = o.product.category.name.toLowerCase();
      const emoji = getCategoryEmoji(categoryName);
      const price = Number(o.wholesalePrice).toLocaleString('es-AR');
      const minQty = o.product.minimumOrderQty || 1;
      const deliveryTag = o.hasDelivery ? `�Yss Envíos (${o.distance} km)` : `�Y"� Retiro`;

      msg +=
        `${emoji} *${index + 1}. ${o.product.name}*\n` +
        `�Y'� *$${price}* x unidad | Mín: ${minQty} uni.\n` +
        `�Y�� ${o.wholesaler.storeName} | ${deliveryTag}\n` +
        `�Y"- Ver más: https://milocal.ar/minorista/ofertas/${o.id}\n\n`;
    });

    msg += `�?"\nEn producción podés reservar escribiendo *reservar N*. En demo esta opción está bloqueada.`;
    await sendWhatsAppText(from, msg);
    return;
  }

  // Mensaje no reconocido en demo: enviar menú interactivo
  await sendWhatsAppButtons(
    from,
    '🤖 *MiLocal.ar — Asistente de Ofertas (Modo Demo)*\n\nNo entendí tu comando en el simulador. ¿Qué querés probar?',
    [
      { id: 'ofertas', title: '�Y"< Ver Ofertas Demo' },
      { id: 'ofertas con reparto', title: '�Yss Con Reparto Demo' },
      { id: 'ayuda', title: '�Y?~ Ver Ayuda Demo' },
    ]
  );
}


