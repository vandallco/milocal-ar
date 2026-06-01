import { NextRequest, NextResponse } from 'next/server';
import {
  getGeneralKPIs,
  getSalesChart,
  getTopProducts,
  getCategoryDistribution,
  getGeographicDistribution,
  getOrderStatusDistribution,
  getTopClients,
  getRecentActivity,
  getWalletAnalytics,
} from '@/app/actions/analytics';
import { requireAuth } from '@/lib/auth-helpers';
import { logger } from '@/lib/logger';

const actionMap: Record<string, (...args: any[]) => Promise<any>> = {
  getGeneralKPIs,
  getSalesChart,
  getTopProducts,
  getCategoryDistribution,
  getGeographicDistribution,
  getOrderStatusDistribution,
  getTopClients,
  getRecentActivity,
  getWalletAnalytics,
};

export async function POST(request: NextRequest) {
  try {
    await requireAuth({ redirectOnError: false });
    const body = await request.json();
    const { action, args = {} } = body;

    if (!action || !actionMap[action]) {
      return NextResponse.json({ success: false, error: `Acción no válida: ${action}` }, { status: 400 });
    }

    const fn = actionMap[action];

    // Las funciones reciben: (period, limit) �?" adaptar según firma
    let result;
    if (action === 'getTopProducts' || action === 'getTopClients' || action === 'getRecentActivity') {
      result = await fn(args.limit);
    } else {
      result = await fn(args.period);
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    logger.error('[Analytics API]', { error });
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

