import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { requireAuth } from '@/lib/auth-helpers';
import { exportOrdersCsv, exportProductsCsv, exportWalletCsv, exportInvoicesCsv } from '@/app/actions/csv-operations';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth({ redirectOnError: false });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'orders';
    const period = searchParams.get('period') || undefined;

    let result;
    switch (type) {
      case 'orders':
        result = await exportOrdersCsv(period);
        break;
      case 'products':
        result = await exportProductsCsv();
        break;
      case 'wallet':
        result = await exportWalletCsv();
        break;
      case 'invoices':
        result = await exportInvoicesCsv();
        break;
      default:
        return NextResponse.json({ error: 'Tipo no válido. Usar: orders, products, wallet, invoices' }, { status: 400 });
    }

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return new NextResponse(result.csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${result.filename}"` } });
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

