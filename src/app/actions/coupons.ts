'use server';

import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { logFromSession } from '@/lib/activity-logger';
import { CouponSchema } from "@/lib/validations/coupon.schema";


// === CREAR CUP�"N (MAYORISTA o ADMIN) ===
export async function createCoupon(data: {
  code: string;
  description?: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  maxUsesTotal?: number;
  maxUsesPerUser?: number;
  startsAt: string; // ISO date
  expiresAt: string; // ISO date
  targetRoles?: string[];
}) {
  const session = await requireAuth();
  if (!["MAYORISTA", "ADMIN"].includes(session.user.role)) {
    throw new Error("No tenés permisos para crear cupones.");
  }

  // Validaciones Zod (P26)
  const validated = CouponSchema.safeParse(data);
  if (!validated.success) {
    throw new Error(validated.error.issues[0].message);
  }

  const validatedData = validated.data;
  
  const normalizedCode = validatedData.code;

  // Verificar código duplicado
  const existing = await prisma.coupon.findUnique({ where: { code: normalizedCode } });
  if (existing) {
    throw new Error("Ya existe un cupón con ese código.");
  }

  const wholesalerId = session.user.role === "MAYORISTA" ? session.user.id : null;

  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: normalizedCode,
        description: validatedData.description || null,
        wholesalerId,
        type: validatedData.type as any,
        value: validatedData.value,
        minOrderAmount: validatedData.minOrderAmount || null,
        maxDiscount: validatedData.maxDiscount || null,
        maxUsesTotal: validatedData.maxUsesTotal || null,
        maxUsesPerUser: validatedData.maxUsesPerUser || null,
        startsAt: new Date(validatedData.startsAt),
        expiresAt: new Date(validatedData.expiresAt),
        targetRoles: (validatedData.targetRoles || []) as any[],
      }
    });


    revalidatePath("/mayorista");
    if (session.user.role === "ADMIN") revalidatePath("/admin");

    // Registrar Creación de Cupón
    logFromSession(session, 'COUPON_CREATED', {
      entity: 'Coupon',
      entityId: coupon.id,
      details: { code: coupon.code, type: data.type, value: data.value },
    });

    return { success: true, couponId: coupon.id, code: coupon.code };
  } catch (error: any) {
    throw new Error("Error al crear el cupón.");
  }
}

// === VALIDAR CUP�"N (para preview en carrito) ===
export async function validateCoupon(couponCode: string) {
  const session = await requireAuth();

  const normalizedCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizedCode },
    include: { wholesaler: true }
  });

  if (!coupon) {
    return { valid: false, error: "Cupón inexistente." };
  }

  // Check activo
  if (!coupon.isActive) {
    return { valid: false, error: "Este cupón está desactivado." };
  }

  // Check vigencia
  const now = new Date();
  if (now < coupon.startsAt) {
    return { valid: false, error: "Este cupón aún no está vigente." };
  }
  if (now > coupon.expiresAt) {
    return { valid: false, error: "Este cupón expiró." };
  }

  // Check rol
  if (coupon.targetRoles.length > 0 && !coupon.targetRoles.includes(session.user.role as any)) {
    return { valid: false, error: "Este cupón no es válido para tu tipo de cuenta." };
  }

  // Check usos totales
  if (coupon.maxUsesTotal && coupon.usedCount >= coupon.maxUsesTotal) {
    return { valid: false, error: "Este cupón ya se agotó." };
  }

  // Check usos por usuario
  if (coupon.maxUsesPerUser) {
    const userUsages = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId: session.user.id }
    });
    if (userUsages >= coupon.maxUsesPerUser) {
      return { valid: false, error: `Ya usaste este cupón ${coupon.maxUsesPerUser} vez/veces.` };
    }
  }

  return {
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: Number(coupon.value),
      minOrderAmount: coupon.minOrderAmount ? Number(coupon.minOrderAmount) : null,
      maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
      description: coupon.description,
      wholesalerName: coupon.wholesaler?.storeName || "Plataforma",
    }
  };
}

// === LISTAR CUPONES DEL MAYORISTA ===
export async function listWholesalerCoupons() {
  const session = await requireRole("MAYORISTA");

  const coupons = await prisma.coupon.findMany({
    take: 100,
    where: { wholesalerId: session.user.id },
    include: {
      usages: {
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { order: { select: { id: true, totalAmount: true, createdAt: true } } }
      }
    },
    orderBy: { createdAt: 'desc' },
  });


  return coupons.map(c => ({
    id: c.id,
    code: c.code,
    description: c.description,
    type: c.type,
    value: Number(c.value),
    minOrderAmount: c.minOrderAmount ? Number(c.minOrderAmount) : null,
    maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
    maxUsesTotal: c.maxUsesTotal,
    usedCount: c.usedCount,
    maxUsesPerUser: c.maxUsesPerUser,
    startsAt: c.startsAt.toISOString(),
    expiresAt: c.expiresAt.toISOString(),
    isActive: c.isActive,
    targetRoles: c.targetRoles,
    recentUsages: c.usages.map(u => ({
      orderId: u.order.id,
      discountAmount: Number(u.discountAmount),
      createdAt: u.createdAt.toISOString(),
    })),
  }));
}

// === LISTAR TODOS LOS CUPONES (ADMIN) ===
export async function listAllCoupons() {
  const session = await requireRole("ADMIN");

  const coupons = await prisma.coupon.findMany({
    take: 100,
    include: {
      wholesaler: { select: { id: true, storeName: true, city: true } },
      _count: { select: { usages: true } }
    },
    orderBy: { createdAt: 'desc' },
  });


  return coupons.map(c => ({
    id: c.id,
    code: c.code,
    description: c.description,
    type: c.type,
    value: Number(c.value),
    minOrderAmount: c.minOrderAmount ? Number(c.minOrderAmount) : null,
    maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
    maxUsesTotal: c.maxUsesTotal,
    usedCount: c.usedCount,
    maxUsesPerUser: c.maxUsesPerUser,
    startsAt: c.startsAt.toISOString(),
    expiresAt: c.expiresAt.toISOString(),
    isActive: c.isActive,
    targetRoles: c.targetRoles,
    wholesalerName: c.wholesaler?.storeName || "Plataforma",
    wholesalerCity: c.wholesaler?.city || null,
    totalUsages: c._count.usages,
  }));
}

// === TOGGLE ACTIVO/INACTIVO ===
export async function toggleCouponStatus(couponId: string) {
  const session = await requireAuth();
  if (!["MAYORISTA", "ADMIN"].includes(session.user.role)) {
    throw new Error("No autorizado.");
  }

  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });

  if (!coupon) throw new Error("Cupón no encontrado.");

  // Mayorista solo puede toggle sus propios cupones
  if (session.user.role === "MAYORISTA" && coupon.wholesalerId !== session.user.id) {
    throw new Error("No podés modificar este cupón.");
  }

  await prisma.coupon.update({
    where: { id: couponId },
    data: { isActive: !coupon.isActive }
  });

  revalidatePath("/mayorista");
  if (session.user.role === "ADMIN") revalidatePath("/admin");

  return { success: true, newStatus: !coupon.isActive };
}

// === ELIMINAR CUP�"N ===
export async function deleteCoupon(couponId: string) {
  const session = await requireAuth();
  if (!["MAYORISTA", "ADMIN"].includes(session.user.role)) {
    throw new Error("No autorizado.");
  }

  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });

  if (!coupon) throw new Error("Cupón no encontrado.");
  if (session.user.role === "MAYORISTA" && coupon.wholesalerId !== session.user.id) {
    throw new Error("No podés eliminar este cupón.");
  }

  await prisma.coupon.delete({ where: { id: couponId } });

  revalidatePath("/mayorista");
  if (session.user.role === "ADMIN") revalidatePath("/admin");

  return { success: true };
}

