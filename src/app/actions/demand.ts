'use server';

import { requireAuth } from "@/lib/auth-helpers";

export interface DemandInsight {
  query: string;
  count: number;
  lastRequested: Date;
  topCities: string[];
}

/**
 * FEATURE-10: Obtener insights de demanda insatisfecha para vendedores
 */
export async function getDemandInsights(): Promise<{ success: boolean; insights?: DemandInsight[]; error?: string }> {
  try {
    const session = await requireAuth();
    if (session.user.role !== 'MAYORISTA' && session.user.role !== 'FABRICA' && session.user.role !== 'ADMIN') {
      throw new Error('No autorizado');
    }

    return { success: true, insights: [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

