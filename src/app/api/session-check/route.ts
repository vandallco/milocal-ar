import { NextResponse } from 'next/server';
import { checkAndUpdateSession } from '@/lib/session-manager';

export async function POST(req: Request) {
  try {
    const { userId, userRole, sessionId } = await req.json();
    if (!userId || !userRole) {
      return NextResponse.json({ valid: false, reason: 'Parámetros inválidos' }, { status: 400 });
    }
    const result = await checkAndUpdateSession(userId, userRole, sessionId);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[API SessionCheck Error]', error);
    return NextResponse.json({ valid: true, error: error.message }, { status: 500 });
  }
}

