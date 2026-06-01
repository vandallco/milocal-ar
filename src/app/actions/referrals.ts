"use server";

import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";

/**
 * FIX-23a: Server Action para referidos
 */
export async function generateReferralCodeAction() {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    const user = await prisma.userProfile.findUnique({
      where: { id: userId },
      select: { referralCode: true, storeName: true }
    });

    if (user?.referralCode) {
      return { success: true, code: user.referralCode };
    }

    // Generar un código basado en el nombre de la tienda + random
    const prefix = (user?.storeName || 'USER').substring(0, 3).toUpperCase();
    const random = randomBytes(3).toString('hex').toUpperCase();
    const code = `${prefix}-${random}`;

    await prisma.userProfile.update({
      where: { id: userId },
      data: { referralCode: code }
    });

    revalidatePath('/minorista/puntos');
    return { success: true, code };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al generar código" };
  }
}

