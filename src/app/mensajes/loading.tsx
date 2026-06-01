// src/app/mensajes/loading.tsx
export default function Loading() {
  return (
    <div className="animate-fade-in max-w-5xl mx-auto p-4 md:p-8 space-y-6">
      <header className="space-y-2">
        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="h-4 w-72 bg-slate-200 rounded animate-pulse" />
      </header>

      {/* Lista de chats skeleton */}
      <div className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm divide-y divide-slate-50">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-slate-100 animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
              <div className="h-3.5 w-64 bg-slate-100 rounded animate-pulse" />
            </div>
            <div className="h-3 w-16 bg-slate-100 rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

