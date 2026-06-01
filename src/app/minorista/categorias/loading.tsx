// src/app/minorista/categorias/loading.tsx
import { CategoryGridSkeleton, TableSkeleton } from '@/components/shared/skeleton';

export default function Loading() {
  return (
    <div className="animate-fade-in space-y-8 p-4 md:p-6 lg:p-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
          <div className="h-3.5 w-80 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="h-12 w-full md:w-96 bg-slate-200 rounded-2xl animate-pulse" />
      </header>

      {/* Grid de Categorías */}
      <CategoryGridSkeleton />

      {/* Grid de Ofertas */}
      <div className="space-y-4">
        <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-64 bg-white rounded-[2.5rem] border border-slate-100 animate-pulse shadow-sm" />
          ))}
        </div>
      </div>
    </div>
  );
}

