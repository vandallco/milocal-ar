// src/components/shared/skeleton.tsx
// Skeletons rediseñados �?" Fase 7: shimmer mejorado, TableSkeleton, ChartSkeleton
import * as React from 'react';
import { cn } from '@/lib/utils';

// �"?�"?�"? Skeleton base con shimmer real �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export const Skeleton: React.FC<SkeletonProps> = ({ className, ...props }) => {
  return (
    <div
      className={cn('rounded-lg skeleton-shimmer', className)}
      {...props}
    />
  );
};

// �"?�"?�"? Skeleton para OfertaCard �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const OfferCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,39,91,0.06)]">
      {/* Área de imagen placeholder */}
      <div className="relative pt-[62.5%]"> {/* aspect 16:10 */}
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>
      {/* Cuerpo */}
      <div className="p-5 space-y-3">
        {/* Marca */}
        <Skeleton className="h-3 w-16" />
        {/* Nombre del producto */}
        <Skeleton className="h-5 w-3/4" />
        {/* Mayorista */}
        <div className="flex items-center gap-2 mt-2">
          <Skeleton className="h-4 w-4 rounded-full" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      </div>
      {/* Footer con precio y timer */}
      <div className="px-5 pb-5 border-t border-slate-50 pt-4 space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        {/* Barra de stock */}
        <Skeleton className="h-2 w-full rounded-full" />
        {/* Botón reservar */}
        <Skeleton className="h-11 w-full rounded-xl mt-2" />
      </div>
    </div>
  );
};


// �"?�"?�"? Skeleton para grilla de categorías �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const CategoryGridSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-2 bg-white border border-slate-100 rounded-2xl p-5">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ))}
    </div>
  );
};

// �"?�"?�"? Skeleton para KPIs del dashboard �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const MetricsSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
};

// �"?�"?�"? Skeleton para tabla de pedidos �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 4,
}) => {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,39,91,0.06)]">
      {/* Header de tabla */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1 max-w-[120px]" />
        ))}
      </div>
      {/* Filas */}
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className={`px-6 py-4 border-b border-slate-50 flex gap-4 items-center ${rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <Skeleton
              key={colIdx}
              className={`h-4 flex-1 ${colIdx === 0 ? 'max-w-[180px]' : colIdx === columns - 1 ? 'max-w-[80px]' : 'max-w-[120px]'}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
};


// �"?�"?�"? Skeleton completo de Dashboard �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <Skeleton className="h-40 w-full rounded-2xl" />
      {/* KPIs */}
      <MetricsSkeleton count={4} />
      {/* Tabla + sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TableSkeleton rows={4} />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
};

// �"?�"?�"? Skeleton para MayoristaCard �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export const MayoristaCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-[0_1px_3px_rgba(0,39,91,0.06)] flex flex-col h-full hover:shadow-md transition-all duration-300">
      {/* Portada */}
      <div className="h-24 bg-slate-50 relative">
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>
      {/* Contenido principal */}
      <div className="p-6 pt-0 relative flex-1 flex flex-col">
        {/* Avatar superpuesto */}
        <div className="w-16 h-16 rounded-2xl border-4 border-white bg-slate-200 overflow-hidden shadow-md -mt-8 mb-4 relative z-10 flex-shrink-0">
          <Skeleton className="absolute inset-0" />
        </div>
        {/* Nombre y dirección */}
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        {/* Footer con rating y botón */}
        <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            <Skeleton className="h-3.5 w-12" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
};

