// src/app/notificaciones/loading.tsx
export default function Loading() {
  return (
    <div className="animate-fade-in max-w-2xl mx-auto p-4 md:p-8 space-y-6">
      <header className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-64 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="h-10 w-24 bg-slate-100 rounded-xl animate-pulse" />
      </header>

      {/* Lista de Notificaciones */}
      <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm divide-y divide-slate-50">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-slate-100 animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
              <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-3 w-20 bg-slate-50 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

