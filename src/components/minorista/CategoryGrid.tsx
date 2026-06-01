'use client';

import React from 'react';
import Link from 'next/link';
import { Package, ChevronRight } from 'lucide-react';

interface CategoryGridProps {
  categories: any[];
  onSelectCategory?: (name: string) => void;
}

export default function CategoryGrid({ categories, onSelectCategory }: CategoryGridProps) {
  return (
    <section id="categorias" className="px-4 md:px-0">
      <div className="flex items-center justify-between mb-6">
        <Link href="/minorista/categorias" className="group">
          <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight flex items-center gap-2 group-hover:text-[#7CB9E8] transition-colors">
            <Package className="w-5 h-5 text-[#7CB9E8]" /> Buscar por categoría <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </h3>
        </Link>
        <Link href="/minorista/categorias" className="text-[10px] font-black text-[#7CB9E8] hover:underline uppercase tracking-widest">
           Explorar Todo �?'
        </Link>
      </div>
      
      <div className="grid grid-cols-4 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
        {categories.map(cat => (
          <Link 
            key={cat.name} 
            href={`/minorista/categorias?category=${encodeURIComponent(cat.name)}`}
            className="bg-white border-2 border-slate-100 rounded-2xl md:rounded-[2.5rem] p-3 md:p-6 flex flex-col items-center justify-center gap-2 md:gap-3 shadow-sm hover:border-[#7CB9E8] hover:shadow-xl transition-all group active:scale-95 hover:-translate-y-1"
          >
            <div className="w-10 h-10 md:w-16 md:h-16 bg-slate-50 rounded-xl md:rounded-2xl flex items-center justify-center text-[#7CB9E8] group-hover:scale-110 transition-transform duration-500 shadow-inner border border-slate-100">
              {cat.icon}
            </div>
            <span className="text-[9px] md:text-[10px] font-black text-slate-600 tracking-wider uppercase text-center leading-tight group-hover:text-slate-900">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

