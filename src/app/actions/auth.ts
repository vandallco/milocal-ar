'use server';

import { prisma } from "@/lib/dal/catalog";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { getCoordinatesFromAddress } from "@/lib/geo";
import { registerReferral } from "./growth";
import { logFromSession } from '@/lib/activity-logger';
import { requireAuth } from "@/lib/auth-helpers";
import { AuthRegisterSchema } from "@/lib/validations/auth.schema";
import { logAction } from "@/lib/audit";

// Alias local para compatibilidad con el código existente
const registerSchema = AuthRegisterSchema;


export async function registerUser(data: {
  storeName: string;
  email?: string;
  whatsappNumber: string;
  password: string;
  city: string; // Todavía se usa como fallback o etiqueta
  role: Role;
  cuit?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  storefrontImageUrl?: string;
  provinceId?: string;
  cityId?: string;
  manualCityName?: string; // P10: Soporte para ciudades faltantes
  street?: string;
  streetNumber?: string;
  block?: string;
  apartment?: string;

  // Campos fábrica (P4)
  legalName?: string;
  industrialArea?: string;
  hasQualityCertification?: boolean;
  referralCode?: string;
}) {
  try {
    let finalCityId = data.cityId;
    let finalCityName = data.city;

    // Si el usuario eligió "Otro", creamos o buscamos la ciudad manual
    if (data.cityId === 'other' && data.manualCityName && data.provinceId) {
      // Normalización: pueblo lindo -> Pueblo Lindo
      const normalizedName = data.manualCityName.trim().split(' ')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');

      const existingCity = await prisma.city.findFirst({
        where: {
          provinceId: data.provinceId,
          name: { equals: normalizedName, mode: 'insensitive' }
        }
      });

      if (existingCity) {
        finalCityId = existingCity.id;
        finalCityName = existingCity.name;
      } else {
        const newCity = await prisma.city.create({
          data: {
            name: normalizedName,
            provinceId: data.provinceId
          }
        });
        finalCityId = newCity.id;
        finalCityName = newCity.name;

        // Notificar al admin para revisión (P10)
        const adminUser = await prisma.userProfile.findFirst({ where: { role: 'ADMIN' } });
        if (adminUser) {
          await prisma.notification.create({
            data: {
              userId: adminUser.id,
              type: 'SYSTEM',
              title: '�Y�� Nueva localidad sugerida',
              message: `Un usuario ha registrado "${normalizedName}" como nueva localidad. Por favor, verificá si es válida y realizá un merge si es un duplicado.`,
              priority: 'LOW',
            }
          });
        }
      }
    }

    // Validaciones Zod (P19)
    const validation = registerSchema.safeParse(data);
    if (!validation.success) {
      return { success: false, error: validation.error.issues[0].message };
    }

    // Rate limiting para evitar ataques de fuerza bruta / enumeración
    const { authLimiter, checkRateLimit } = await import("@/lib/ratelimit");
    const { getClientIdentifier } = await import("@/lib/ip-utils");
    const ip = await getClientIdentifier();
    const rateLimit = await checkRateLimit(ip, authLimiter);
    if (!rateLimit.success) {
      const waitSeconds = Math.ceil((rateLimit.reset - Date.now()) / 1000);
      return { success: false, error: `Demasiados intentos. Esperá ${waitSeconds} segundo${waitSeconds > 1 ? 's' : ''}.` };
    }

    // Sanitizar whatsappNumber �?" solo dígitos y +
    const cleanPhone = data.whatsappNumber.replace(/[^\d+]/g, "");

    const existing = await prisma.userProfile.findUnique({
      where: { whatsappNumber: cleanPhone },
    });

    if (existing) {
      // Para mitigar enumeración, respondemos un error genérico después de rate limit
      return { success: false, error: "Credenciales inválidas o número no disponible para registro." };
    }

    // Auto-geocodificar si no hay coordenadas
    let latitude = data.latitude;
    let longitude = data.longitude;

    if (!latitude || !longitude) {
      try {
        const coords = await getCoordinatesFromAddress(data.address || "", data.city);
        if (coords) {
          latitude = coords.lat;
          longitude = coords.lng;
        }
      } catch {
        // Silencioso �?" la geocodificación es opcional
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Whitelist de seguridad para Roles (P3 del reporte de IA)
    const allowedRoles: Role[] = ["MINORISTA", "MAYORISTA", "FABRICA"];
    const finalRole = allowedRoles.includes(data.role) ? data.role : "MINORISTA";

    const newUser = await prisma.userProfile.create({
      data: {
        storeName: data.storeName.trim(),
        email: data.email || null,
        whatsappNumber: cleanPhone,
        password: hashedPassword,
        city: finalCityName.trim(),
        role: finalRole,
        cuit: data.cuit || null,
        address: data.address || null,
        latitude: latitude || null,
        longitude: longitude || null,
        storefrontImageUrl: data.storefrontImageUrl || null,
        provinceId: data.provinceId || null,
        cityId: finalCityId || null,
        street: data.street || null,
        streetNumber: data.streetNumber || null,
        block: data.block || null,
        apartment: data.apartment || null,
        isWaitlisted: false, // Se actualizará abajo si aplica
        isActive: true,
        subscriptionActive: true,
        reputationScore: 100,

        // Campos fábrica (P4)
        legalName: data.legalName || null,
        industrialArea: data.industrialArea || null,
        hasQualityCertification: data.hasQualityCertification || false,
      },
    });

    // P1/P3 Rollout Guard: Verificar si la zona está activa
    let isWaitlisted = false;
    let announcement = null;

    if (data.provinceId) {
      const provinceData = await prisma.province.findUnique({ where: { id: data.provinceId } });
      if (provinceData && !provinceData.active) {
        isWaitlisted = true;
        announcement = provinceData.announcement;
      }

      if (data.cityId && data.cityId !== 'other') {
        const cityData = await prisma.city.findUnique({ where: { id: data.cityId } });
        if (cityData && !cityData.active) {
            isWaitlisted = true;
            // El anuncio de la ciudad tiene prioridad sobre el de la provincia
            if (cityData.announcement) announcement = cityData.announcement;
        }
      }
    }

    if (isWaitlisted) {
      await prisma.userProfile.update({
        where: { id: newUser.id },
        data: { isWaitlisted: true }
      });

      // Registrar intento para analíticas
      await prisma.registrationAttempt.create({
        data: {
          email: cleanPhone,
          provinceId: data.provinceId || '',
          role: data.role,
          reason: 'WAITLIST'
        }
      });

      return { 
        success: true, 
        isWaitlisted: true,
        userId: newUser.id,
        announcement
      };
    }

    // Registrar Registro (no hay sesión activa en el flujo de registro público)
    logFromSession(null, 'REGISTER', {
      entity: 'UserProfile',
      entityId: newUser.id,
      details: { storeName: data.storeName, city: data.city, role: data.role },
    });

    await logAction({
      userId: newUser.id,
      userRole: newUser.role,
      action: 'REGISTER',
      resourceType: 'User',
      resourceId: newUser.id,
      metadata: { storeName: data.storeName, city: data.city, role: data.role },
    });

    // 7. Procesar Referido si existe
    if (data.referralCode) {
      await registerReferral(newUser.id, data.referralCode);
    }

    // Enviar email de bienvenida (Fase 12)
    if (newUser.email) {
      try {
        const { sendWelcomeEmail } = await import('@/lib/email');
        await sendWelcomeEmail({
          name: newUser.storeName,
          email: newUser.email,
          role: newUser.role,
        });
      } catch (welcomeMailErr) {
        console.error('[registerUser] Error al enviar email de bienvenida:', welcomeMailErr);
      }
    }

    return { success: true, userId: newUser.id };

  } catch (error: unknown) {
    return { success: false, error: "Ocurrió un error al registrar. Intentá de nuevo." };
  }
}

// Completar perfil post-OAuth
export async function completeOAuthProfile(data: {
  storeName: string;
  city: string;
  role?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  cuit?: string;
}) {
  try {
    const session = await requireAuth();

    const userId = session.user.id;

    if (!data.storeName || !data.city) {
      return { success: false, error: "Datos incompletos." };
    }

    let latitude = data.latitude;
    let longitude = data.longitude;

    if ((!latitude || !longitude) && data.address) {
      try {
        const coords = await getCoordinatesFromAddress(data.address, data.city);
        if (coords) {
          latitude = coords.lat;
          longitude = coords.lng;
        }
      } catch {
        // Silencioso
      }
    }

    // Whitelist de seguridad para OAuth (P4 del reporte de IA)
    const allowedRoles: Role[] = ["MINORISTA", "MAYORISTA"];
    const finalRole = (data.role && allowedRoles.includes(data.role as Role)) 
      ? (data.role as Role) 
      : "MINORISTA";

    await prisma.userProfile.update({
      where: { id: userId },
      data: {
        storeName: data.storeName.trim(),
        city: data.city.trim(),
        role: finalRole,
        address: data.address || null,
        latitude: latitude || null,
        longitude: longitude || null,
        cuit: data.cuit || null,
      },
    });

    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: "Error al guardar el perfil." };
  }
}

