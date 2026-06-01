import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';

export async function GET() {
  try {
    await requireRole('ADMIN');

    const configs = await prisma.systemConfig.findMany();
    const configMap = configs.reduce((acc: any, c) => {
      acc[c.key] = c.value;
      return acc;
    }, {});

    return NextResponse.json({ success: true, configs: configMap });
  } catch (err: any) {
    const status = err.message.includes('No autorizado') || err.message.includes('rol') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireRole('ADMIN');
    const body = await request.json();

    const allowedKeys = [
      'demo_mode', 'launch_date', 
      'payment_cbu', 'payment_alias', 'payment_cuit', 
      'payment_beneficiary', 'payment_bank'
    ];

    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        await prisma.systemConfig.upsert({
          where: { key },
          update: { value: String(body[key]) },
          create: { key, value: String(body[key]) }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    const status = err.message.includes('No autorizado') || err.message.includes('rol') ? 403 : 500;
    return NextResponse.json({ success: false, error: err.message }, { status });
  }
}

