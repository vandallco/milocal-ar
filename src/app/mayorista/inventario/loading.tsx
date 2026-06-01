// src/app/mayorista/inventario/loading.tsx
import { TableSkeleton } from '@/components/shared/skeleton';

export default function Loading() {
  return (
    <div className="animate-fade-in max-w-7xl mx-auto p-4 md:p-10 space-y-10">
      {/* Header Section */}
      <div className="bg-slate-900 rounded-3xl p-10 h-44 animate-pulse shadow-sm" />

      {/* Search and tools */}
      <div className="flex gap-4">
        <div className="flex-1 h-14 bg-white border border-slate-100 rounded-2xl animate-pulse" />
        <div className="w-14 h-14 bg-white border border-slate-100 rounded-2xl animate-pulse" />
        <div className="w-36 h-14 bg-slate-900 rounded-2xl animate-pulse" />
      </div>

      {/* Grid de stock */}
      <TableSkeleton rows={5} columns={4} />
    </div>
  );
}

