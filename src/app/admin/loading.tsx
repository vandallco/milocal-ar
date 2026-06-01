import React from 'react';

export default function Loading() {
  return (
    <div className="p-8 md:p-10 space-y-10 animate-pulse">
      {/* Admin Header */}
      <div className="h-24 bg-slate-900 rounded-panel w-full" />

      {/* Admin Quick Actions */}
      <div className="flex gap-4 overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 w-32 bg-slate-100 rounded-xl" />
        ))}
      </div>

      {/* KPIs Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-40 bg-white border border-slate-100 rounded-modal shadow-sm" />
        ))}
      </div>

      {/* Main Stats Charts */}
      <div className="h-[400px] bg-white border border-slate-100 rounded-modal" />
      
      {/* Users Table */}
      <div className="h-[400px] bg-white border border-slate-100 rounded-panel" />
    </div>
  );
}

