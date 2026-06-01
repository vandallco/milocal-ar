import React from 'react';
import { LABEL_CLASS } from '@/lib/design-tokens';

export default function Loading() {
  return (
    <div className="p-8 md:p-10 space-y-10 animate-pulse">
      {/* Header Skeleton */}
      <div className="h-32 bg-slate-100 rounded-panel w-full" />

      {/* Stats Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-slate-50 border border-slate-100 rounded-2xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-10 w-48 bg-slate-100 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 bg-slate-50 border border-slate-100 rounded-modal" />
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-10 w-48 bg-slate-100 rounded-lg" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-slate-50 border border-slate-100 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

