'use server';

import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { generateTOTPSecret, verifyTOTP } from '@/lib/mfa';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redis } from '@/lib/redis'; // Reusar instancia de Redis global

/**
 * Genera el secreto TOTP para el usuario autenticado.
 */
export async function generateMFASecretAction() {
  const session = await requireAuth();
  if (session.user.role !== 'MAYORISTA' && session.user.role !== 'ADMIN') {
    throw new Error('Solo Mayoristas y Administradores pueden configurar MFA.');
  }

  // Buscar el email del usuario
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: { email: true, whatsappNumber: true }
  });

  const identifier = user?.email || user?.whatsappNumber || session.user.id;
  const { secret, uri } = generateTOTPSecret(identifier);

  return { secret, uri };
}

/**
 * Verifica el código inicial y activa el MFA para el usuario, generando códigos de recuperación.
 */
export async function verifyAndEnableMFAAction(code: string, secret: string) {
  const session = await requireAuth();
  if (session.user.role !== 'MAYORISTA' && session.user.role !== 'ADMIN') {
    throw new Error('No autorizado');
  }

  // 1. Validar el código TOTP
  const isValid = verifyTOTP(secret, code);
  if (!isValid) {
    throw new Error('El código ingresado es incorrecto. Verificá que la hora de tu celular esté sincronizada.');
  }

  // 2. Generar 10 códigos de recuperación alfanuméricos
  const plainRecoveryCodes: string[] = [];
  const hashedRecoveryCodes: string[] = [];

  for (let i = 0; i < 10; i++) {
    const part1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const part2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const rawCode = `${part1}-${part2}`;
    plainRecoveryCodes.push(rawCode);
    
    const hashed = await bcrypt.hash(rawCode, 10);
    hashedRecoveryCodes.push(hashed);
  }

  // 3. Guardar en la base de datos
  await prisma.userProfile.update({
    where: { id: session.user.id },
    data: {
      mfaEnabled: true,
      mfaSecret: secret,
      mfaRecoveryCodes: hashedRecoveryCodes as any,
    }
  });

  revalidatePath('/shared/profile');

  // Registrar auditoría
  const { logAction } = await import('@/lib/audit');
  logAction({
    userId: session.user.id,
    userRole: session.user.role,
    action: 'UPDATE_PROFILE',
    resourceType: 'User',
    resourceId: session.user.id,
    metadata: { mfaEnabled: true },
  });

  return { success: true, recoveryCodes: plainRecoveryCodes };
}

/**
 * Verifica el código MFA durante el proceso de inicio de sesión.
 * Incluye un límite de 3 intentos fallidos con bloqueo temporal de 5 minutos mediante Redis.
 */
export async function verifyMFACodeAction(code: string) {
  const session = await requireAuth();
  const userId = session.user.id;

  // 1. Verificar bloqueo por intentos fallidos (Redis)
  const redisKey = `mfa_attempts:${userId}`;
  let attempts = 0;

  if (redis) {
    const cachedAttempts = await redis.get<string>(redisKey);
    attempts = cachedAttempts ? parseInt(cachedAttempts, 10) : 0;
    
    if (attempts >= 3) {
      const ttl = await redis.ttl(redisKey);
      const waitMinutes = Math.ceil(ttl / 60);
      throw new Error(`Demasiados intentos fallidos. Tu cuenta está temporalmente bloqueada para verificación 2FA. Esperá ${waitMinutes} minuto${waitMinutes > 1 ? 's' : ''}.`);
    }
  }

  // 2. Buscar el secreto en la base de datos
  const user = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { mfaSecret: true, mfaRecoveryCodes: true }
  });

  if (!user || !user.mfaSecret) {
    throw new Error('MFA no está configurado para esta cuenta.');
  }

  // 3. Validar código TOTP normal
  let isValid = verifyTOTP(user.mfaSecret, code);
  let isRecoveryCodeUsed = false;

  // 4. Si no es un TOTP válido, verificar si es un código de recuperación
  if (!isValid && user.mfaRecoveryCodes && Array.isArray(user.mfaRecoveryCodes)) {
    const recoveryCodes = user.mfaRecoveryCodes as string[];
    
    for (let i = 0; i < recoveryCodes.length; i++) {
      const isMatch = await bcrypt.compare(code, recoveryCodes[i]);
      if (isMatch) {
        isValid = true;
        isRecoveryCodeUsed = true;
        
        // Remover el código de recuperación usado
        const updatedCodes = recoveryCodes.filter((_, idx) => idx !== i);
        await prisma.userProfile.update({
          where: { id: userId },
          data: { mfaRecoveryCodes: updatedCodes as any }
        });
        break;
      }
    }
  }

  // 5. Manejar resultado de la verificación
  if (isValid) {
    // �?xito: Limpiar intentos
    if (redis) {
      await redis.del(redisKey);
    }
    
    // Registrar auditoría
    const { logAction } = await import('@/lib/audit');
    logAction({
      userId,
      userRole: session.user.role,
      action: 'LOGIN',
      resourceType: 'User',
      resourceId: userId,
      metadata: { mfaVerified: true, isRecoveryCodeUsed },
    });

    return { success: true };
  } else {
    // Fallo: Incrementar intentos
    if (redis) {
      const newAttempts = attempts + 1;
      if (newAttempts >= 3) {
        // Bloquear por 5 minutos (300 segundos)
        await redis.setex(redisKey, 300, newAttempts.toString());
        throw new Error('Código incorrecto. Límite de intentos alcanzado. Verificación bloqueada por 5 minutos.');
      } else {
        await redis.setex(redisKey, 300, newAttempts.toString()); // Refrescar expiración
      }
    }
    throw new Error(`Código incorrecto. Te quedan ${3 - (attempts + 1)} intento${3 - (attempts + 1) !== 1 ? 's' : ''}.`);
  }
}

/**
 * Desactiva el MFA de la cuenta si el usuario está autenticado.
 */
export async function disableMFAAction() {
  const session = await requireAuth();
  
  await prisma.userProfile.update({
    where: { id: session.user.id },
    data: {
      mfaEnabled: false,
      mfaSecret: null,
      mfaRecoveryCodes: Prisma.DbNull
    }
  });

  revalidatePath('/shared/profile');

  // Registrar auditoría
  const { logAction } = await import('@/lib/audit');
  logAction({
    userId: session.user.id,
    userRole: session.user.role,
    action: 'UPDATE_PROFILE',
    resourceType: 'User',
    resourceId: session.user.id,
    metadata: { mfaEnabled: false },
  });

  return { success: true };
}

