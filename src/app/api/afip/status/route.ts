import { NextResponse, NextRequest } from 'next/server';
import { getAfipStatus } from '@/lib/afip/afip-bridge';
import { requireAuth } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  try {
    // 1. Autenticación de Sesión
    await requireAuth({ redirectOnError: false });

    // 2. Seguridad Adicional: API Key (si está configurada)
    const authHeader = req.headers.get('authorization');
    const apiKey = process.env.AFIP_API_KEY;
    
    if (apiKey && authHeader !== `Bearer ${apiKey}`) {
      return NextResponse.json({ success: false, error: 'Acceso no autorizado (Invalid API Key)' }, { status: 403 });
    }

    const status = getAfipStatus();
    return NextResponse.json({ success: true, status });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'No autorizado' }, { status: 401 });
  }
}

