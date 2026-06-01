export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 p-6 animate-pulse">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="h-64 bg-white rounded-2xl" />
            <div className="h-40 bg-white rounded-2xl" />
          </div>
          <div className="h-48 bg-white rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
