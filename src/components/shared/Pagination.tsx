// src/components/shared/Pagination.tsx
// Componente de paginación premium y responsive �?" Fase 9
'use client';

import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const handlePrev = () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  };

  // Generar números de página a mostrar
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Paginación con elipsis
      pages.push(1);
      
      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 2) {
        end = 4;
      } else if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }

      if (start > 2) {
        pages.push('ellipsis-start');
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push('ellipsis-end');
      }

      pages.push(totalPages);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <nav
      role="navigation"
      aria-label="Paginación de resultados"
      className="flex items-center justify-between border-t border-slate-100 bg-white px-4 py-4 sm:px-6 rounded-3xl shadow-sm mt-6"
    >
      {/* Vista Móvil: Simplificada (Solo Anterior / Siguiente) */}
      <div className="flex flex-1 justify-between sm:hidden">
        <button
          onClick={handlePrev}
          disabled={currentPage === 1}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-700 hover:bg-slate-50 disabled:opacity-50 min-h-[44px] min-w-[44px] transition-all select-none"
        >
          Anterior
        </button>
        <div className="flex items-center text-xs font-bold text-slate-500">
          Página {currentPage} de {totalPages}
        </div>
        <button
          onClick={handleNext}
          disabled={currentPage === totalPages}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-700 hover:bg-slate-50 disabled:opacity-50 min-h-[44px] min-w-[44px] transition-all select-none"
        >
          Siguiente
        </button>
      </div>

      {/* Vista Desktop: Paginación Completa con Números */}
      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold text-slate-500">
            Mostrando página <span className="font-extrabold text-slate-900">{currentPage}</span> de{' '}
            <span className="font-extrabold text-slate-900">{totalPages}</span>
          </p>
        </div>
        <div>
          <div className="inline-flex gap-1.5" aria-label="Pagination">
            <button
              onClick={handlePrev}
              disabled={currentPage === 1}
              className="relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-500 hover:bg-slate-50 disabled:opacity-40 min-h-[38px] transition-all select-none"
            >
              Anterior
            </button>
            
            {pageNumbers.map((page, idx) => {
              if (page === 'ellipsis-start' || page === 'ellipsis-end') {
                return (
                  <span
                    key={`${page}-${idx}`}
                    className="relative inline-flex items-center px-3 py-2 text-xs font-bold text-slate-400"
                  >
                    ...
                  </span>
                );
              }

              const isCurrent = page === currentPage;

              return (
                <button
                  key={page}
                  onClick={() => onPageChange(page as number)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`relative inline-flex items-center rounded-xl px-3 py-2 text-xs font-black transition-all min-h-[38px] min-w-[38px] justify-center ${
                    isCurrent
                      ? 'bg-[#00275B] text-white shadow-md'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}

            <button
              onClick={handleNext}
              disabled={currentPage === totalPages}
              className="relative inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-500 hover:bg-slate-50 disabled:opacity-40 min-h-[38px] transition-all select-none"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

