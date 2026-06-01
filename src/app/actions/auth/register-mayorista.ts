// src/app/actions/auth/register-mayorista.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { resolveCountryForUser } from '@/lib/country-detection';
import { grantCredits } from '@/lib/credits';
import { logFromSession } from '@/lib/activity-logger';
import { sendWhatsAppText } from '@/lib/whatsapp';

interface RegisterMayoristaInput {
  phone: string;
  businessName: string;
  contactName: string;
  contactLastName: string;
  city: string;
  address: string;
  categories: string[];
  cuit?: string;
  email?: string;
  deliveryZoneEnabled?: boolean;
  deliveryRadiusKm?: number;
  deliveryFeeARS?: number;
  businessHours?: { open: string; close: string };
  bankData?: { cbu: string; alias: string; bankName: string };
}

export async function registerMayorista(data: RegisterMayoristaInput) {
  try {
    if (
      !data.phone ||
      !data.businessName ||
      !data.contactName ||
      !data.contactLastName ||
      !data.city ||
      !data.address ||
      !data.categories ||
      data.categories.length === 0
    ) {
      return { success: false, error: 'Completá todos los campos obligatorios.' };
    }

    const cleanPhone = data.phone.replace(/[^\d+]/g, '');

    // Verificar si ya existe
    const existing = await prisma.userProfile.findUnique({
      where: { whatsappNumber: cleanPhone },
    });

    if (existing) {
      return { success: false, error: 'Este número de teléfono ya está registrado.' };
    }

    // Resolver país por prefijo
    const country = await resolveCountryForUser(cleanPhone);

    const defaultPassword = await bcrypt.hash('milocal_default_pass_123', 10);

    // Buscar si existe la ciudad
    let cityRecord = await prisma.city.findFirst({
      where: { name: { contains: data.city, mode: 'insensitive' } },
    });

    // Guardar metadata extendida del mayorista
    const metadata = {
      contactName: data.contactName,
      contactLastName: data.contactLastName,
      categories: data.categories,
      businessHours: data.businessHours || { open: '08:00', close: '18:00' },
      bankData: data.bankData || null,
    };

    // Crear UserProfile Mayorista
    const newUser = await prisma.userProfile.create({
      data: {
        storeName: data.businessName.trim(),
        whatsappNumber: cleanPhone,
        password: defaultPassword,
        role: Role.MAYORISTA,
        city: data.city.trim(),
        cityId: cityRecord ? cityRecord.id : null,
        countryId: country.id,
        address: data.address,
        cuit: data.cuit || null,
        email: data.email || null,
        offersDelivery: data.deliveryZoneEnabled || false,
        defaultDeliveryRadius: data.deliveryRadiusKm || 20,
        deliveryCost: data.deliveryFeeARS || null,
        metadata: JSON.stringify(metadata),
        isActive: true,
        isWaitlisted: false,
      },
    });

    // Otorgar 50 créditos de bienvenida
    await grantCredits(
      newUser.id,
      50,
      'welcome_bonus',
      'Créditos de bienvenida por registro'
    );

    // Crear zona de entrega inicial si está activa
    if (data.deliveryZoneEnabled && cityRecord) {
      await prisma.deliveryZone.create({
        data: {
          mayoristaId: newUser.id,
          cityId: cityRecord.id,
          radiusKm: data.deliveryRadiusKm || 20,
          deliveryFee: data.deliveryFeeARS || null,
          active: true,
        },
      });
    }

    // Enviar WhatsApp de bienvenida
    const welcomeMsg = `�Y'< ¡Hola ${data.contactName}! Bienvenido a MiLocal.ar como Mayorista.\n\n` +
      `Acreditamos *50 créditos de bienvenida* en tu cuenta para que empieces a publicar tus ofertas.\n` +
      `Podés acceder a tu panel en https://milocal.ar/login con tu teléfono registrado.\n\n` +
      `¡Muchos éxitos en tus ventas! �Ys?`;
    await sendWhatsAppText(cleanPhone, welcomeMsg);

    logFromSession(null, 'REGISTER_MAYORISTA', {
      entity: 'UserProfile',
      entityId: newUser.id,
      details: { businessName: data.businessName, phone: cleanPhone },
    });

    return { success: true, userId: newUser.id };
  } catch (error: any) {
    console.error('Error al registrar mayorista:', error);
    return { success: false, error: 'Ocurrió un error al procesar el registro.' };
  }
}

