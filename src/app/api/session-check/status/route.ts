import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const SESSION_TIMEOUT_MS = {
  MINORISTA: 60 * 60 * 1000,
  MAYORISTA: 30 * 60 * 1000,
  ADMIN: 15 * 60 * 1000,
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ authenticated: false, remainingMs: 0 });
    }

    const user = await prisma.userProfile.findUnique({
      where: { id: session.user.id },
      select: { lastActivityAt: true, role: true },
    });

    if (!user) {
      return NextResponse.json({ authenticated: false, remainingMs: 0 });
    }

    const timeout = SESSION_TIMEOUT_MS[user.role as keyof typeof SESSION_TIMEOUT_MS] 
      || SESSION_TIMEOUT_MS.MINORISTA;

    if (!user.lastActivityAt) {
      return NextResponse.json({ authenticated: true, remainingMs: timeout });
    }

    const elapsed = Date.now() - new Date(user.lastActivityAt).getTime();
    const remainingMs = Math.max(0, timeout - elapsed);

    return NextResponse.json({ authenticated: true, remainingMs });
  } catch (error: any) {
    console.error('[API SessionStatus Error]', error);
    return NextResponse.json({ authenticated: false, error: error.message }, { status: 500 });
  }
}

