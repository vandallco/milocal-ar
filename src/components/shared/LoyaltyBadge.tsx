"use client";

import React from 'react';

interface LoyaltyBadgeProps {
  points: number;
  showPoints?: boolean;
}

export default function LoyaltyBadge({ points, showPoints = false }: LoyaltyBadgeProps) {
  const getLevel = (pts: number) => {
    if (pts >= 2000) return { name: 'PLATINUM', color: 'bg-slate-900 border-[#7CB9E8] text-[#7CB9E8] shadow-[#7CB9E8]/20', icon: '💎' };
    if (pts >= 500) return { name: 'ORO', color: 'bg-amber-500 border-amber-200 text-white shadow-amber-500/20', icon: '🥇' };
    if (pts >= 100) return { name: 'PLATA', color: 'bg-slate-200 border-slate-300 text-slate-700', icon: '🥈' };
    return { name: 'BRONCE', color: 'bg-orange-100 border-orange-200 text-orange-700', icon: '🥉' };
  };

  const level = getLevel(points);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`px-3 py-1 rounded-full border text-[9px] font-black tracking-widest flex items-center gap-1.5 shadow-sm transition-all hover:scale-105 ${level.color}`}>
         <span>{level.icon}</span>
         <span>{level.name}</span>
      </div>
      {showPoints && (
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
          {points} PTS
        </span>
      )}
    </div>
  );
}

