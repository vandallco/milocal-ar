import { NextRequest, NextResponse } from 'next/server';
import { resolveUserCity } from '@/lib/geo';
import { requireAuth } from '@/lib/auth-helpers';
import { checkRateLimit, geoResolveLimit } from '@/lib/ratelimit';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth({ redirectOnError: false });
    
    // Rate Limiting (0.7)
    const rateResult = await checkRateLimit(`geo:resolve:${session.user.id}`, geoResolveLimit);
    if (!rateResult.success) {
      return NextResponse.json({ success: false, error: rateResult.error || 'Demasiadas solicitudes' }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');

    if (!latStr || !lngStr) {
      return NextResponse.json({ success: false, error: 'Coordenadas lat y lng requeridas' }, { status: 400 });
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ success: false, error: 'Coordenadas inválidas' }, { status: 400 });
    }

    const resolvedCity = await resolveUserCity(session.user.id, { lat, lng });

    return NextResponse.json({ success: true, city: resolvedCity });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: error.message === 'No autenticado' ? 401 : 500 });
  }
}

