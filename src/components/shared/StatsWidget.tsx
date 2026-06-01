import React from 'react';
import { LABEL_CLASS } from '@/lib/design-tokens';

interface StatsWidgetProps {
  title: string;
  stats: { label: string; value: number | string; icon: string }[];
  color?: 'celeste' | 'navy' | 'rose' | 'amber';
}

export default function StatsWidget({ title, stats, color = 'celeste' }: StatsWidgetProps) {
  const colorMap = {
    celeste: 'bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20',
    navy: 'bg-[#00275B]/10 text-[#00275B] border-[#00275B]/20',
    rose: 'bg-[#FF5C39]/10 text-[#FF5C39] border-[#FF5C39]/20',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };

  return (
    <div className="bg-white border border-slate-100 rounded-modal p-8 shadow-sm">
      <h3 className={`${LABEL_CLASS} text-slate-400 mb-6 flex items-center gap-2`}>
        <span className={`w-2 h-2 rounded-full ${color === 'rose' ? 'bg-[#FF5C39]' : 'bg-[#7CB9E8]'}`}></span>
        {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="flex flex-col">
            <div className="flex items-center gap-3 mb-1">
              <span className="text-sm">{stat.icon}</span>
              <span className="text-[10px] font-bold text-slate-500 uppercase">{stat.label}</span>
            </div>
            <span className="text-3xl font-black text-slate-900 tracking-tighter">
              {stat.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

