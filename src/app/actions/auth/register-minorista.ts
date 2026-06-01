// src/app/actions/auth/register-minorista.ts
'use server';

import { prisma } from '@/lib/dal/catalog';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { resolveCountryForUser } from '@/lib/country-detection';
import { logFromSession } from '@/lib/activity-logger';

interface RegisterMinoristaInput {
  phone: string;
  name: string;
  city: string;
  address?: string;
  email?: string;
}

export async function registerMinorista(data: RegisterMinoristaInput) {
  try {
    if (!data.phone || !data.name || !data.city) {
      return { success: false, error: 'Los campos teléfono, nombre y ciudad son obligatorios.' };
    }

    const cleanPhone = data.phone.replace(/[^\d+]/g, '');
    
    // Validar nombre
    if (data.name.length < 2 || data.name.length > 100) {
      return { success: false, error: 'El nombre del kiosco debe tener entre 2 y 100 caracteres.' };
    }

    // Verificar si ya existe
    const existing = await prisma.userProfile.findUnique({
      where: { whatsappNumber: cleanPhone },
    });

    if (existing) {
      return { success: false, error: 'Este número de teléfono ya está registrado.' };
    }

    // Resolver país por prefijo
    const country = await resolveCountryForUser(cleanPhone);

    // Contraseña por defecto ya que es inicio por teléfono/bot
    const defaultPassword = await bcrypt.hash('milocal_default_pass_123', 10);

    // Buscar si existe la ciudad
    let cityRecord = await prisma.city.findFirst({
      where: { name: { contains: data.city, mode: 'insensitive' } },
    });

    // Crear UserProfile Minorista
    const newUser = await prisma.userProfile.create({
      data: {
        storeName: data.name.trim(),
        whatsappNumber: cleanPhone,
        password: defaultPassword,
        role: Role.MINORISTA,
        city: data.city.trim(),
        cityId: cityRecord ? cityRecord.id : null,
        countryId: country.id,
        address: data.address || null,
        email: data.email || null,
        isActive: true,
        isWaitlisted: false,
      },
    });

    // Registrar log
    logFromSession(null, 'REGISTER_MINORISTA', {
      entity: 'UserProfile',
      entityId: newUser.id,
      details: { storeName: data.name, phone: cleanPhone },
    });

    return { success: true, userId: newUser.id };
  } catch (error: any) {
    console.error('Error al registrar minorista:', error);
    return { success: false, error: 'Ocurrió un error al procesar el registro.' };
  }
}

