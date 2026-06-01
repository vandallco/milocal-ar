import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';

export async function GET() {
  try {
    const session = await requireAuth({ redirectOnError: false });

    const where = session.user.role === 'MAYORISTA' || session.user.role === 'FABRICA'
      ? { issuerId: session.user.id }
      : { receiverId: session.user.id };

    const total = await prisma.invoice.count({ where });
    const approved = await prisma.invoice.count({ where: { ...where, status: 'APPROVED' } });
    const pending = await prisma.invoice.count({ where: { ...where, status: 'PENDING' } });
    const simulated = await prisma.invoice.count({ where: { ...where, simulated: true } });
    const real = await prisma.invoice.count({ where: { ...where, simulated: false } });
    const sumResult = await prisma.invoice.aggregate({
      where: { ...where, status: 'APPROVED' },
      _sum: { totalAmount: true } });

    return NextResponse.json({
      success: true,
      stats: {
        total,
        approved,
        pending,
        simulated,
        real,
        totalAmount: Number(sumResult._sum.totalAmount || 0) } });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

