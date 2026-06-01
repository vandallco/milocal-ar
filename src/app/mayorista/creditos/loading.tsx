// src/app/mayorista/creditos/loading.tsx
import { MetricsSkeleton } from '@/components/shared/skeleton';

export default function Loading() {
  return (
    <div className="animate-fade-in max-w-5xl mx-auto p-4 md:p-8 space-y-8">
      <header className="space-y-2">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="h-4 w-80 bg-slate-200 rounded animate-pulse" />
      </header>

      {/* Tarjeta de saldo */}
      <div className="bg-slate-950 rounded-[2rem] p-8 h-48 animate-pulse shadow-sm" />

      {/* Métricas */}
      <MetricsSkeleton count={3} />
    </div>
  );
}

