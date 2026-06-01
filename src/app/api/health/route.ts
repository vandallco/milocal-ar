import { NextResponse } from 'next/server';
import { prisma } from '@/lib/dal/catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  const checks: Record<string, 'OK' | 'DOWN'> = {
    database: 'DOWN',
    services: 'DOWN',
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = 'OK';
  } catch {
    checks.database = 'DOWN';
  }

  const dbOk = checks.database === 'OK';
  checks.services = dbOk ? 'OK' : 'DOWN';

  if (!dbOk) {
    return NextResponse.json({ status: 'DOWN', checks }, { status: 500 });
  }

  return NextResponse.json({ status: 'UP', checks }, { status: 200 });
}
