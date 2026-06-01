import React from 'react';

export default function Loading() {
  return (
    <div className="p-8 md:p-10 space-y-10 animate-pulse">
      {/* Welcome Banner */}
      <div className="h-40 bg-slate-900 rounded-panel w-full" />

      {/* Stats Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-white border border-slate-100 rounded-modal" />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="h-[500px] bg-white border border-slate-100 rounded-modal" />
        <div className="h-[500px] bg-white border border-slate-100 rounded-modal" />
      </div>
    </div>
  );
}

