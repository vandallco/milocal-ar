'use server';

import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";

export interface ActivityLogEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
}

interface PaginationResult {
  logs: ActivityLogEntry[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Obtener logs de actividad con filtros y paginacion.
 * ADMIN ve todos. MAYORISTA/FABRICA ven solo los suyos.
 * MINORISTA no tiene acceso.
 */
export async function getActivityLogs(filters: {
  page?: number;
  limit?: number;
  action?: string;
  entity?: string;
  userId?: string;
  userRole?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
} = {}): Promise<PaginationResult> {
  const session = await requireRole(['ADMIN', 'MAYORISTA', 'FABRICA']);

  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 25, 100);
  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};

  // Non-admin solo ven sus propios logs
  if (session.user.role !== 'ADMIN') {
    where.userId = session.user.id;
  }

  if (filters.action) where.action = filters.action;
  if (filters.entity) where.entity = filters.entity;
  if (filters.userId) where.userId = filters.userId;
  if (filters.userRole) where.userRole = filters.userRole;

  // Date range
  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom);
    if (filters.dateTo) where.createdAt.lte = new Date(filters.dateTo);
  }

  // Search by user name or details
  if (filters.search) {
    where.OR = [
      { user: { storeName: { contains: filters.search, mode: 'insensitive' } } },
      { action: { contains: filters.search, mode: 'insensitive' } },
      { details: { contains: filters.search } },
    ];
  }

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      include: {
        user: {
          select: { storeName: true, city: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return {
    logs: logs.map((log) => ({
      id: log.id,
      userId: log.userId,
      userName: log.user?.storeName || 'Desconocido',
      userRole: log.userRole,
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      details: log.details,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt.toISOString(),
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Obtener estadisticas resumidas de actividad.
 */
export async function getActivityStats() {
  await requireRole('ADMIN');

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalLogs,
    todayLogs,
    weekLogs,
    monthLogs,
    actionsByType,
    actionsByRole,
    recentActions,
  ] = await Promise.all([
    prisma.activityLog.count(),
    prisma.activityLog.count({ where: { createdAt: { gte: today } } }),
    prisma.activityLog.count({ where: { createdAt: { gte: thisWeek } } }),
    prisma.activityLog.count({ where: { createdAt: { gte: thisMonth } } }),
    prisma.activityLog.groupBy({ by: ['action'], _count: { action: true }, orderBy: { _count: { action: 'desc' } }, take: 10 }),
    prisma.activityLog.groupBy({ by: ['userRole'], _count: { userRole: true } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { user: { select: { storeName: true } } } }),
  ]);

  return {
    totalLogs,
    todayLogs,
    weekLogs,
    monthLogs,
    actionsByType: actionsByType.map((a) => ({ action: a.action, count: a._count.action })),
    actionsByRole: actionsByRole.map((a) => ({ role: a.userRole, count: a._count.userRole })),
    recentActions: recentActions.map((a) => ({
      action: a.action,
      userName: a.user?.storeName || 'Desconocido',
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

/**
 * Exportar logs como CSV (ADMIN only).
 */
export async function exportActivityLogsCsv(filters: {
  action?: string;
  entity?: string;
  dateFrom?: string;
  dateTo?: string;
} = {}): Promise<string> {
  
  await requireRole('ADMIN');

  const where: any = {};
  if (filters.action) where.action = filters.action;
  if (filters.entity) where.entity = filters.entity;
  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom);
    if (filters.dateTo) where.createdAt.lte = new Date(filters.dateTo);
  }

  const logs = await prisma.activityLog.findMany({
    where,
    include: { user: { select: { storeName: true } } },
    orderBy: { createdAt: 'desc' },
    take: 10000, // Limitar a 10k registros para no sobrecargar
  });

  // Generar CSV
  const headers = ['Fecha', 'Usuario', 'Rol', 'Accion', 'Entidad', 'ID Entidad', 'IP', 'Detalles'];
  const rows = logs.map((log) => [
    log.createdAt.toISOString(),
    log.user?.storeName || 'Desconocido',
    log.userRole,
    log.action,
    log.entity || '',
    log.entityId || '',
    log.ipAddress || '',
    log.details || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');

  return csvContent;
}

