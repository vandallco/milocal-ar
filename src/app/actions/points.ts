"use server";

import { requireAuth } from "@/lib/auth-helpers";
import { redeemPointsForCredit } from "@/lib/points";
import { revalidatePath } from "next/cache";

/**
 * FIX-22c: Server Action para canje de puntos
 */
export async function redeemPointsAction(points: number) {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    const result = await redeemPointsForCredit(userId, points);
    
    revalidatePath('/minorista/puntos');
    revalidatePath('/shared/profile');
    
    return { success: true, creditAmount: result.creditAmount };
  } catch (error: any) {
    return { success: false, error: error.message || "Error al canjear puntos" };
  }
}

