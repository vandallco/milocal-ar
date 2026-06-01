'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from '@/lib/auth-helpers';
import { revalidatePath } from "next/cache";
import { VerificationStatus } from "@prisma/client";
import { logFromSession } from '@/lib/activity-logger';
import { notifyVerificationStatus } from "@/lib/notification-engine";
import { VerificationSchema, SystemConfigSchema } from "@/lib/validations/admin.schema";
import { logger } from "@/lib/logger";
import { randomUUID } from "crypto";

async function getAdminSession() {
  return await requireRole(['ADMIN']);
}

/**
 * Gestión de Verificaciones (Mesa de Entradas)
 */
export async function getPendingVerifications() {
  await getAdminSession();
  try {
    const users = await prisma.userProfile.findMany({
      take: 500,
      where: {
        verificationStatus: 'PENDING',
        role: { in: ['MAYORISTA', 'FABRICA'] }
      },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, data: JSON.parse(JSON.stringify(users)) };
  } catch (error: Error | any) {
    return { success: false, error: error.message };
  }
}

export async function processVerification(userId: string, status: VerificationStatus, notes?: string) {
  const validated = VerificationSchema.safeParse({ id: userId, status, notes });
  if (!validated.success) {
    return { success: false, error: validated.error.issues[0].message };
  }
  const session = await getAdminSession();
  try {
    const user = await prisma.userProfile.update({
      where: { id: userId },
      data: {
        verificationStatus: status,
        verificationNotes: notes
      }
    });

    logFromSession(session, 'USER_VERIFICATION_UPDATED', {
      entity: 'UserProfile',
      entityId: userId,
      details: { status, notes }
    });

    // Notificar al usuario (NUEVO)
    await notifyVerificationStatus(userId, status, notes);

    revalidatePath('/admin');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Gestión de Configuración Global
 */
export async function getGlobalConfigs() {
  await getAdminSession();
  try {
    const configs = await prisma.systemConfig.findMany({ take: 500 });

    const configMap = configs.reduce((acc: Record<string, string>, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    return { success: true, data: configMap };
  } catch (error: Error | any) {
    return { success: false, error: error.message };
  }
}

export async function setGlobalConfig(key: string, value: string, type: string = 'STRING') {
  const validated = SystemConfigSchema.safeParse({ key, value });
  if (!validated.success) {
    return { success: false, error: validated.error.issues[0].message };
  }
  const session = await getAdminSession();
  try {
    const config = await prisma.systemConfig.upsert({
      where: { key },
      update: { value, type },
      create: { key, value, type }
    });

    logFromSession(session, 'CONFIG_UPDATED', {
      entity: 'SystemConfig',
      entityId: config.id,
      details: { key, value }
    });

    revalidatePath('/admin');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Gestión de Catálogo Maestro (Administración)
 */
export async function getGlobalCategories() {
  await getAdminSession();
  try {
    const categories = await prisma.category.findMany({
      take: 500,
      include: { _count: { select: { products: true } } }
    });
    return { success: true, data: JSON.parse(JSON.stringify(categories)) };
  } catch (error: Error | any) {
    return { success: false, error: error.message };
  }
}

export async function updateCategory(id: string, name: string) {
  await getAdminSession();
  try {
    await prisma.category.update({
      where: { id },
      data: { name }
    });
    revalidatePath('/admin');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Auditoría Global (Logs)
 * M-03: Cursor-based pagination �?" evita cargar hasta 500 registros con joins en RAM
 */
export async function getAdminLogs(cursor?: string, limit: number = 50) {
  await getAdminSession();
  try {
    const take = Math.min(limit, 100) + 1; // +1 para detectar hasMore

    const logs = await prisma.activityLog.findMany({
      take,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
      orderBy: { id: 'desc' },
      include: {
        user: { select: { storeName: true, role: true } }
      }
    });

    const hasMore = logs.length > Math.min(limit, 100);
    const data = hasMore ? logs.slice(0, Math.min(limit, 100)) : logs;
    const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;

    return {
      success: true,
      data: JSON.parse(JSON.stringify(data)),
      nextCursor,
      hasMore
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * SINCRONIZADOR GEOGRÁFICO (Seeder de Argentina)
 */
export async function seedGeography() {
  const session = await getAdminSession();
  
  const argentinaData = [
    { province: "Ciudad Autónoma de Buenos Aires", cities: ["CABA"] },
    { province: "Buenos Aires", cities: ["La Plata", "Mar del Plata", "Bahía Blanca", "San Isidro", "Tigre", "Pilar", "Luján", "Quilmes", "Lanús", "Avellaneda"] },
    { province: "Córdoba", cities: ["Córdoba", "Villa Carlos Paz", "Río Cuarto", "Villa María", "San Francisco"] },
    { province: "Santa Fe", cities: ["Rosario", "Santa Fe", "Rafaela", "Venado Tuerto", "Reconquista"] },
    { province: "Mendoza", cities: ["Mendoza", "San Rafael", "Godoy Cruz", "Maipú", "Luján de Cuyo"] },
    { province: "Tucumán", cities: ["San Miguel de Tucumán", "Yerba Buena", "Tafí Viejo"] },
    { province: "Salta", cities: ["Salta", "San Ramón de la Nueva Orán", "Tartagal"] },
    { province: "Misiones", cities: ["Posadas", "Puerto Iguazú", "Oberá"] },
    { province: "Chaco", cities: ["Resistencia", "Presidencia Roque Sáenz Peña"] },
    { province: "Corrientes", cities: ["Corrientes", "Goya", "Paso de los Libres"] },
    { province: "Entre Ríos", cities: ["Paraná", "Concordia", "Gualeguaychú"] },
    { province: "San Juan", cities: ["San Juan", "Rawson", "Rivadavia"] },
    { province: "Jujuy", cities: ["San Salvador de Jujuy", "San Pedro de Jujuy"] },
    { province: "Río Negro", cities: ["San Carlos de Bariloche", "Viedma", "General Roca", "Cipolletti"] },
    { province: "Neuquén", cities: ["Neuquén", "Plottier", "Centenario"] },
    { province: "Chubut", cities: ["Comodoro Rivadavia", "Trelew", "Puerto Madryn", "Rawson"] },
    { province: "San Luis", cities: ["San Luis", "Villa Mercedes"] },
    { province: "Catamarca", cities: ["San Fernando del Valle de Catamarca"] },
    { province: "La Rioja", cities: ["La Rioja", "Chilecito"] },
    { province: "La Pampa", cities: ["Santa Rosa", "General Pico"] },
    { province: "Santiago del Estero", cities: ["Santiago del Estero", "La Banda"] },
    { province: "Santa Cruz", cities: ["Río Gallegos", "El Calafate"] },
    { province: "Tierra del Fuego", cities: ["Ushuaia", "Río Grande"] },
    { province: "Formosa", cities: ["Formosa"] },
  ];

  try {
    for (const item of argentinaData) {
      const prov = await prisma.province.upsert({
        where: { name: item.province },
        update: {},
        create: { name: item.province }
      });

      for (const cityName of item.cities) {
        await prisma.city.upsert({
          where: { name_provinceId: { name: cityName, provinceId: prov.id } },
          update: {},
          create: { name: cityName, provinceId: prov.id }
        });
      }
    }

    logFromSession(session, 'GEOGRAPHY_SYNC', {
      details: { provinces: argentinaData.length }
    });

    revalidatePath('/admin');
    return { success: true };
  } catch (error: Error | any) {
    return { success: false, error: error.message };
  }
}

/**
 * ROTACI�"N DE LOGS (Maintenance)
 */

/**
 * Limpieza de logs �?" FUNCI�"N INTERNA (sin auth)
 * Usada por: cron maestro
 * FIX V-01: cleanupOldLogs tenía requireRole('ADMIN') �?' sin sesión en cron �?' logs nunca se limpiaban
 */
export async function cleanupOldLogsInternal(daysToKeep: number = 90) {
  try {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() - daysToKeep);

    const result = await prisma.activityLog.deleteMany({
      where: { createdAt: { lt: threshold } }
    });

    logger.info(`Cleanup de logs completado`, { deleted: result.count, daysToKeep });
    return { success: true, count: result.count };
  } catch (error: any) {
    logger.error("Error en cleanup de logs", { error: error.message });
    return { success: false, error: "Error interno" };
  }
}

/**
 * Limpieza de logs �?" Server Action pública (CON auth de ADMIN)
 * Usada por: panel de administración
 */
export async function cleanupOldLogs() {
  const session = await getAdminSession();
  try {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const result = await prisma.activityLog.deleteMany({
      where: {
        createdAt: { lt: ninetyDaysAgo }
      }
    });

    logFromSession(session, 'LOGS_CLEANUP', {
      details: { deletedCount: result.count, thresholdDate: ninetyDaysAgo }
    });

    revalidatePath('/admin');
    return { success: true, count: result.count };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * GESTI�"N DE FÁBRICAS
 */
export async function getFactories() {
  await getAdminSession();
  try {
    const factories = await prisma.userProfile.findMany({
      where: { role: 'FABRICA' },
      include: {
        _count: { select: { manufacturedProducts: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, data: JSON.parse(JSON.stringify(factories)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * ESTADÍSTICAS DE CALIDAD (NPS y Salud de Red)
 */
export async function getQualityStats() {
  await getAdminSession();
  try {
    // Simulación de NPS basada en disputas resueltas vs abiertas
    const totalDisputes = await prisma.dispute.count();
    const resolvedDisputes = await prisma.dispute.count({ 
      where: { status: { in: ['RESOLVED_BANNED', 'DISMISSED'] } } 
    });
    
    const nps = totalDisputes > 0 ? Math.round((resolvedDisputes / totalDisputes) * 100) : 100;
    
    // Usuarios inactivos (+7 días)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const inactiveCount = await prisma.userProfile.count({
      where: { 
        updatedAt: { lt: sevenDaysAgo },
        role: { not: 'ADMIN' }
      }
    });

    return { 
      success: true, 
      data: { 
        nps, 
        inactiveCount,
        disputeResolutionRate: totalDisputes > 0 ? (resolvedDisputes / totalDisputes) : 1
      } 
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * INTELIGENCIA DE DEMANDA
 */
export async function getIntelligenceData() {
  await getAdminSession();
  try {
    // Agrupación de pedidos por marca/categoría para ver demanda
    const topCategories = await prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10
    });

    return { success: true, data: { topCategories } };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * INTEGRACIONES (Conectores)
 * V-03: Reemplazado Math.random() por randomUUID() �?" criptográficamente seguro
 * M-05: PENDIENTE �?" el modelo IntegrationKey NO existe en el schema Prisma.
 *        La key se genera y retorna pero NO se persiste en DB.
 *        Implementar modelo IntegrationKey en schema.prisma antes de usar en producción.
 */
export async function generateIntegrationKey(name: string) {
  const session = await getAdminSession();
  try {
    // V-03: Math.random() no es criptográficamente seguro �?" usamos randomUUID()
    const key = `ml_${randomUUID().replace(/-/g, '')}`;

    await prisma.integrationKey.create({ 
      data: { label: name, key, active: true, userId: session.user.id } 
    });
    
    logFromSession(session, 'INTEGRATION_KEY_GENERATED', {
      details: { connectorName: name }
    });

    return { success: true, key };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
/**
 * MONITOR DE INTEGRIDAD (FIX-24b)
 */
export async function checkDataIntegrity() {
  await getAdminSession();
  try {
    const issues = [];

    // FIX-26: Buscar OrderItems huérfanos sin cargar en memoria
    const orphanedItemsResult = await prisma.$queryRaw<[{ count: number }]>`
      SELECT COUNT(*) as count FROM "OrderItem" 
      WHERE "orderId" NOT IN (SELECT id FROM "Order")
    `;
    const orphanedItems = Number(orphanedItemsResult[0]?.count || 0);
    if (orphanedItems > 0) issues.push({ level: 'CRITICAL', message: `${orphanedItems} items de pedido huérfanos detectados.` });

    // FIX-26: Buscar transacciones de puntos huérfanos sin cargar en memoria
    const orphanedPointsResult = await prisma.$queryRaw<[{ count: number }]>`
      SELECT COUNT(*) as count FROM "PointsLedger" 
      WHERE "userId" NOT IN (SELECT id FROM "UserProfile")
    `;
    const orphanedPoints = Number(orphanedPointsResult[0]?.count || 0);
    if (orphanedPoints > 0) issues.push({ level: 'WARNING', message: `${orphanedPoints} registros de puntos sin usuario asociado.` });

    // 3. Buscar inconsistencias en Wallet (Ej: saldo negativo no permitido)
    const negativeWallets = await prisma.wallet.count({
      where: { balanceArg: { lt: 0 } }
    });
    if (negativeWallets > 0) issues.push({ level: 'CRITICAL', message: `${negativeWallets} billeteras con saldo negativo detectadas.` });

    return { 
      success: true, 
      data: {
        timestamp: new Date(),
        status: issues.length === 0 ? 'HEALTHY' : 'ISSUE_DETECTED',
        issues
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

