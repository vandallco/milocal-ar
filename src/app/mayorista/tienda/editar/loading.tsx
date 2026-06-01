// src/app/mayorista/tienda/editar/loading.tsx
export default function Loading() {
  return (
    <div className="animate-fade-in max-w-4xl mx-auto p-4 md:p-10 space-y-8">
      <header className="space-y-2">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="h-4 w-96 bg-slate-200 rounded animate-pulse" />
      </header>

      {/* Formulario Skeleton */}
      <div className="bg-white border border-slate-100 rounded-[2rem] p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
          <div className="h-12 w-full bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
            <div className="h-12 w-full bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
            <div className="h-12 w-full bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
          <div className="h-32 w-full bg-slate-50 border border-slate-100 rounded-2xl animate-pulse" />
        </div>

        <div className="h-12 w-32 bg-slate-900 rounded-xl animate-pulse ml-auto" />
      </div>
    </div>
  );
}

