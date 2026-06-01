import { NextRequest, NextResponse } from 'next/server';
import { consultarComprobanteAfip } from '@/app/actions/afip-real';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    await requireAuth({ redirectOnError: false });

    const body = await request.json();
    const { invoiceId } = body;

    if (!invoiceId) {
      return NextResponse.json({ success: false, error: 'invoiceId requerido' }, { status: 400 });
    }

    const result = await consultarComprobanteAfip(invoiceId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

