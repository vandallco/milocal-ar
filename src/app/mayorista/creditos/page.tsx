// src/app/mayorista/creditos/page.tsx
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { getBalance } from '@/lib/credits';
import CreditosClientView from './CreditosClientView';

export const dynamic = 'force-dynamic';

export default async function MayoristaCreditosPage() {
  // Exigir rol de MAYORISTA
  const session = await requireRole('MAYORISTA');
  const userId = session.user.id;

  // Obtener saldo de créditos
  const balance = await getBalance(userId);

  // Obtener paquetes de créditos activos
  const packages = await prisma.creditPackage.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
  });

  // Obtener compras de créditos previas del usuario
  const purchases = await prisma.creditPurchase.findMany({
    where: { userId },
    include: {
      package: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  // Obtener configuraciones de transferencia bancaria desde system_configs
  const bankConfigs = await prisma.systemConfig.findMany({
    where: {
      key: {
        in: ['payment_cbu', 'payment_alias', 'payment_cuit', 'payment_beneficiary', 'payment_bank'],
      },
    },
  });

  const bankData = {
    cbu: bankConfigs.find(c => c.key === 'payment_cbu')?.value || '0000003100001234567890',
    alias: bankConfigs.find(c => c.key === 'payment_alias')?.value || 'milocal.ar.pagos',
    cuit: bankConfigs.find(c => c.key === 'payment_cuit')?.value || '30-00000000-0',
    beneficiary: bankConfigs.find(c => c.key === 'payment_beneficiary')?.value || 'MiLocal.ar S.R.L.',
    bank: bankConfigs.find(c => c.key === 'payment_bank')?.value || 'Banco Nación',
  };

  // Formatear datos para el componente de cliente
  const formattedPackages = packages.map(p => ({
    id: p.id,
    name: p.name,
    credits: p.credits,
    priceARS: p.priceARS,
    bonusCredits: p.bonusCredits ?? 0,
  }));

  const formattedPurchases = purchases.map(p => ({
    id: p.id,
    packageName: p.package.name,
    credits: p.credits,
    priceARS: p.priceARS,
    status: p.status,
    paymentMethod: p.paymentMethod,
    proofUrl: p.proofUrl,
    notes: p.notes,
    createdAt: p.createdAt.toISOString(),
  }));

  const isDemoMode = process.env.IS_DEMO_MODE === 'true' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  const hasMpToken = !!(process.env.MP_ACCESS_TOKEN);

  return (
    <CreditosClientView
      balance={balance}
      packages={formattedPackages}
      purchases={formattedPurchases}
      bankData={bankData}
      isDemoMode={isDemoMode}
      hasMpToken={hasMpToken}
    />
  );
}

