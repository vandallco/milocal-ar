"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit3, 
  Trash2, 
  Eye, 
  Copy,
  Package,
  ArrowUpDown
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Link from 'next/link';

interface ProductCatalogViewProps {
  products: any[];
  categories: any[];
}

export default function ProductCatalogView({ products, categories }: ProductCatalogViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.brand.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-8">
      {/* HEADER & ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic">Catálogo <span className="text-[#7CB9E8]">Maestro</span></h2>
          <p className="text-slate-500 font-bold text-sm">Gestiona los productos que ofreces al mercado.</p>
        </div>
        <Link href="/fabrica/catalogo/nuevo">
          <button className="bg-[#7CB9E8] text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-[#7CB9E8]/80 transition-all shadow-lg shadow-[#7CB9E8]/25 active:scale-95">
            <Plus size={18} strokeWidth={3} /> Nuevo Producto
          </button>
        </Link>
      </div>

      {/* FILTERS BAR */}
      <Card className="border-none shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#7CB9E8] transition-colors" size={18} />
            <input 
              type="text"
              placeholder="Buscar por nombre, SKU o marca..."
              className="w-full bg-slate-50 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-[#7CB9E8]/20 transition-all outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Filter className="text-slate-400" size={18} />
            <select 
              className="bg-slate-50 border-none rounded-2xl py-3 px-4 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-[#7CB9E8]/20 transition-all outline-none"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">Todas las Categorías</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* PRODUCTS GRID/TABLE */}
      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredProducts.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: idx * 0.03 }}
            >
              <Card className="group border-none shadow-sm hover:shadow-xl transition-all duration-300 rounded-3xl overflow-hidden bg-white">
                <CardContent className="p-0">
                  <div className="flex flex-col md:flex-row items-center gap-6 p-4">
                    {/* Image Placeholder */}
                    <div className="w-24 h-24 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-200 shrink-0 group-hover:scale-105 transition-transform duration-500 border border-slate-100">
                      {product.images?.[0] ? (
                        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover rounded-2xl" />
                      ) : (
                        <Package size={32} />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8] bg-[#F0F7FF] px-2 py-0.5 rounded-full">
                          {product.sku}
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full">
                          {product.category?.name || 'General'}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 truncate tracking-tight">{product.name}</h3>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{product.brand}</p>
                    </div>

                    {/* Stats */}
                    <div className="hidden lg:grid grid-cols-2 gap-8 px-8 border-x border-slate-50">
                      <div className="text-center">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Costo Fábrica</p>
                        <p className="text-sm font-black text-slate-900">${Number(product.factoryCostPrice || 0).toLocaleString('es-AR')}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Sugerido Venta</p>
                        <p className="text-sm font-black text-[#7CB9E8]">${Number(product.suggestedRetailPrice || 0).toLocaleString('es-AR')}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={`/fabrica/catalogo/${product.id}`}>
                        <button className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:text-[#7CB9E8] hover:bg-[#F0F7FF] transition-all active:scale-90">
                          <Eye size={18} strokeWidth={2.5} />
                        </button>
                      </Link>
                      <button className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:text-[#00275B] hover:bg-[#00275B]/10 transition-all active:scale-90">
                        <Edit3 size={18} strokeWidth={2.5} />
                      </button>
                      <button className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all active:scale-90">
                        <Trash2 size={18} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredProducts.length === 0 && (
          <div className="p-20 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Search size={40} />
            </div>
            <p className="text-slate-400 font-bold">No se encontraron productos que coincidan con tu búsqueda.</p>
          </div>
        )}
      </div>
    </div>
  );
}

