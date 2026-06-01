// src/components/search/SearchBar.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter, useSearchParams } from 'next/navigation';

interface SearchBarProps {
  className?: string;
  isInlineHeader?: boolean;
}

export default function SearchBar({ className = "", isInlineHeader = false }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchRef = useRef<HTMLDivElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Obtener radio dinámicamente de los parámetros de búsqueda de la URL o usar 40km como fallback de cercanía
  const activeRadius = searchParams.get('r') || searchParams.get('radius') || '40';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Hacer scroll automático al elemento resaltado
  useEffect(() => {
    if (highlightedIndex >= 0 && resultsContainerRef.current) {
      const container = resultsContainerRef.current;
      const elements = container.querySelectorAll('[role="option"]');
      const activeElement = elements[highlightedIndex] as HTMLElement;
      
      if (activeElement) {
        const containerTop = container.scrollTop;
        const containerBottom = containerTop + container.clientHeight;
        const elemTop = activeElement.offsetTop;
        const elemBottom = elemTop + activeElement.clientHeight;

        if (elemTop < containerTop) {
          container.scrollTop = elemTop;
        } else if (elemBottom > containerBottom) {
          container.scrollTop = elemBottom - container.clientHeight;
        }
      }
    }
  }, [highlightedIndex]);

  const handleSearch = async (val: string) => {
    setQuery(val);
    setHighlightedIndex(-1); // Resetear al escribir
    
    if (val.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    setIsOpen(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(val)}`);
      const data = await res.json();
      if (data.success) {
        // Limitar a máximo 5 resultados en el dropdown
        setResults(data.results.slice(0, 5));
      }
    } catch (err) {
      console.error('Error searching:', err);
    } finally {
      setLoading(false);
    }
  };

  const onSelectResult = (result: any) => {
    setIsOpen(false);
    setQuery(result.name);
    router.push(`/buscar?q=${encodeURIComponent(result.name)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }

    if (!results.length) {
      if (e.key === 'Enter' && query.trim().length > 0) {
        e.preventDefault();
        setIsOpen(false);
        router.push(`/buscar?q=${encodeURIComponent(query)}`);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setIsOpen(true);
        setHighlightedIndex(prev => Math.min(prev + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setIsOpen(true);
        setHighlightedIndex(prev => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && results[highlightedIndex]) {
          onSelectResult(results[highlightedIndex]);
        } else if (query.trim().length > 0) {
          setIsOpen(false);
          router.push(`/buscar?q=${encodeURIComponent(query)}`);
        }
        break;
    }
  };

  return (
    <div 
      ref={searchRef} 
      role="combobox"
      aria-expanded={isOpen && results.length > 0}
      aria-haspopup="listbox"
      aria-controls="search-results"
      className={`relative w-full z-50 ${className}`}
    >
      <div className="relative flex items-center">
        <div className="absolute left-4 text-slate-400">
          <Search size={18} />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar productos, marcas o proveedores..."
          aria-label="Buscar productos y mayoristas"
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-activedescendant={highlightedIndex >= 0 ? `option-${highlightedIndex}` : undefined}
          className={`w-full pl-12 pr-12 rounded-2xl bg-white border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#7CB9E8] focus:border-transparent transition-all duration-200 text-xs font-bold text-slate-700 ${isInlineHeader ? 'h-10' : 'h-12'}`}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
        />
        {loading && (
          <div className="absolute right-12">
            <Loader2 className="animate-spin text-[#7CB9E8]" size={16} />
          </div>
        )}
        {query && (
          <button 
            onClick={() => { setQuery(''); setResults([]); setHighlightedIndex(-1); }}
            className="absolute right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Limpiar búsqueda"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
          >
            <div 
              id="search-results"
              role="listbox"
              ref={resultsContainerRef}
              className="max-h-80 overflow-y-auto"
            >
              {results.map((res, i) => (
                <button
                  key={res.id}
                  id={`option-${i}`}
                  role="option"
                  aria-selected={i === highlightedIndex}
                  onClick={() => onSelectResult(res)}
                  onMouseEnter={() => setHighlightedIndex(i)}
                  className={`w-full flex items-center gap-4 p-4 hover:bg-slate-50 border-b border-slate-50 last:border-0 transition-colors text-left cursor-pointer ${i === highlightedIndex ? 'bg-slate-100 outline-none' : ''}`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#D6EBF7]/60 flex items-center justify-center text-[#4A90B8] flex-shrink-0">
                    <Search size={16} />
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="font-extrabold text-slate-900 text-xs truncate">{res.name}</div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold truncate mt-0.5">
                      <span>{res.brand || 'Genérico'}</span>
                      <span>�?�</span>
                      <span>{res.category}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-xs font-black text-[#4A90B8]">
                      ${res.minPrice?.toLocaleString('es-AR')}
                    </div>
                    <div className="text-[9px] text-slate-400 font-bold mt-0.5">
                      {res.vendorCount} {res.vendorCount === 1 ? 'proveedor' : 'proveedores'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <span>Presioná Enter para buscar todo</span>
              <div className="flex items-center gap-1">
                <MapPin size={12} className="text-[#4A90B8]" />
                <span>Radio: {activeRadius}km</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


