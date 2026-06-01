// src/app/admin/creditos/page.tsx
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { Role } from '@prisma/client';
import nextDynamic from 'next/dynamic';

// Importación dinámica del Client Component (sin ssr:false �?" no permitido en Server Components)
const AdminCreditsClient = nextDynamic(() => import('./AdminCreditsClient'), {
  loading: () => (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="h-20 bg-white border border-slate-100 rounded-2xl animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-48 bg-white border border-slate-100 rounded-2xl animate-pulse" />
        ))}
      </div>
      <div className="h-96 bg-white border border-slate-100 rounded-2xl animate-pulse" />
    </div>
  )
});

// Forzar renderizado dinámico (no cachear esta ruta)
export const dynamic = 'force-dynamic';

export default async function AdminCreditosPage() {
  await requireRole('ADMIN');

  // Obtener todos los mayoristas
  const mayoristas = await prisma.userProfile.findMany({
    where: { role: Role.MAYORISTA, isActive: true },
    select: {
      id: true,
      storeName: true,
      whatsappNumber: true,
      creditTransactions: {
        orderBy: { id: 'desc' },
        take: 1,
        select: { balanceAfter: true }
      }
    }
  });

  const formattedWholesalers = mayoristas.map(m => ({
    id: m.id,
    storeName: m.storeName,
    phone: m.whatsappNumber,
    balance: m.creditTransactions[0]?.balanceAfter ?? 0
  }));

  // Obtener transacciones de créditos
  const transactions = await prisma.creditTransaction.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { storeName: true, role: true }
      }
    },
    take: 100
  });

  const formattedTransactions = transactions.map(t => ({
    id: t.id,
    userId: t.userId,
    storeName: t.user.storeName,
    userRole: t.user.role,
    amount: t.amount,
    balanceAfter: t.balanceAfter,
    type: t.type,
    description: t.description,
    createdAt: t.createdAt.toISOString()
  }));

  // Obtener paquetes de créditos
  const packages = await prisma.creditPackage.findMany({
    orderBy: { sortOrder: 'asc' }
  });

  const formattedPackages = packages.map(p => ({
    id: p.id,
    name: p.name,
    credits: p.credits,
    priceARS: p.priceARS,
    bonusCredits: p.bonusCredits ?? 0,
    active: p.active,
    sortOrder: p.sortOrder
  }));

  // Obtener provincias
  const provinces = await prisma.province.findMany({
    orderBy: { name: 'asc' }
  });

  const formattedProvinces = provinces.map(p => ({
    id: p.id,
    name: p.name
  }));

  return (
    <AdminCreditsClient 
      wholesalers={formattedWholesalers}
      transactions={formattedTransactions}
      packages={formattedPackages}
      provinces={formattedProvinces}
    />
  );
}

