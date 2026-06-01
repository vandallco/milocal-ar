import { getMayoristaDetailedMetrics } from "@/app/actions/analytics/get-metrics";
import { serialize } from "@/lib/serialize";
import nextDynamic from 'next/dynamic';

// Importación dinámica del Client Component (sin ssr:false �?" no permitido en Server Components)
const AnalyticsView = nextDynamic(() => import('./AnalyticsView'), {
  loading: () => (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="h-20 bg-white border border-slate-100 rounded-2xl animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-24 bg-white border border-slate-100 rounded-2xl animate-pulse" />
        ))}
      </div>
      <div className="h-96 bg-white border border-slate-100 rounded-2xl animate-pulse" />
    </div>
  )
});

// Forzar renderizado dinámico (no cachear esta ruta)
export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const stats = await getMayoristaDetailedMetrics();

  return (
    <AnalyticsView stats={serialize(stats)} />
  );
}

