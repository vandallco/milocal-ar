// src/app/minorista/mayoristas/loading.tsx
export default function Loading() {
  return (
    <div className="animate-fade-in max-w-6xl mx-auto px-4 py-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-96 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="h-11 w-48 bg-slate-200 rounded-2xl animate-pulse" />
      </header>

      {/* Buscador y Filtros */}
      <div className="h-16 bg-white rounded-2xl border border-slate-100 shadow-sm animate-pulse" />

      {/* Grid de Mayoristas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-80 bg-white rounded-2xl border border-slate-100 shadow-sm animate-pulse" />
        ))}
      </div>
    </div>
  );
}

