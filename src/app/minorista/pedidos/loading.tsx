// src/app/minorista/pedidos/loading.tsx
import { TableSkeleton } from '@/components/shared/skeleton';

export default function Loading() {
  return (
    <div className="animate-fade-in max-w-3xl mx-auto p-4 md:p-6 space-y-8">
      <header className="flex justify-between items-end mb-4">
        <div className="space-y-2">
          <div className="h-6 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-48 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="h-10 w-28 bg-slate-200 rounded-xl animate-pulse" />
      </header>

      {/* Selector de Tabs Principal */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm gap-2">
        <div className="flex-1 h-11 bg-slate-100 rounded-xl animate-pulse" />
        <div className="flex-1 h-11 bg-slate-100 rounded-xl animate-pulse" />
      </div>

      <div className="space-y-4">
        <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
        <TableSkeleton rows={4} columns={3} />
      </div>
    </div>
  );
}

