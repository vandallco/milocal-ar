import { NextRequest, NextResponse } from 'next/server';
import { validateCsvFile } from '@/lib/csv-security';
import { importProductsCsv } from '@/app/actions/csv-operations';
import { requireAuth } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth({ redirectOnError: false });

    if (session.user.role !== 'MAYORISTA' && session.user.role !== 'FABRICA') {
      return NextResponse.json({ success: false, error: 'Solo mayoristas y fábricas pueden importar' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No se envió ningún archivo' }, { status: 400 });
    }

    // Validar archivo
    const fileCheck = validateCsvFile(file);
    if (!fileCheck.valid) {
      return NextResponse.json({ success: false, error: fileCheck.error }, { status: 400 });
    }

    // Leer contenido como texto
    const csvText = await file.text();

    // Importar
    const result = await importProductsCsv(csvText);

    return NextResponse.json(result);
  } catch (error: unknown) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

