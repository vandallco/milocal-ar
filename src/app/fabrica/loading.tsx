import React from 'react';

export default function Loading() {
  return (
    <div className="p-8 md:p-10 space-y-10 animate-pulse">
      {/* Brand Profile Banner */}
      <div className="h-48 bg-slate-900 rounded-panel w-full" />

      {/* Production & Audit Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-white border border-slate-100 rounded-modal shadow-sm" />
        ))}
      </div>

      {/* Inventory Table Skeleton */}
      <div className="bg-white border border-slate-100 rounded-panel overflow-hidden shadow-sm">
        <div className="h-16 bg-slate-50 border-b border-slate-100 w-full" />
        <div className="p-8 space-y-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="h-12 bg-slate-50 rounded-lg flex-1" />
              <div className="h-12 bg-slate-50 rounded-lg w-32" />
              <div className="h-12 bg-slate-50 rounded-lg w-24" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

