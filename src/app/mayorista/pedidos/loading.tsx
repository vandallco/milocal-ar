// src/app/mayorista/pedidos/loading.tsx
import { TableSkeleton } from '@/components/shared/skeleton';

export default function Loading() {
  return (
    <div className="animate-fade-in max-w-7xl mx-auto p-4 md:p-10 space-y-8">
      <header className="flex justify-between items-center mb-6">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-48 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-20 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-11 w-32 bg-slate-100 rounded-xl animate-pulse" />
        </div>
      </header>

      {/* Tabs y Buscador */}
      <div className="flex justify-between gap-4 bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 w-28 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-10 w-64 bg-slate-50 rounded-xl animate-pulse" />
      </div>

      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}

