// src/components/shared/EmptyState.tsx
// Componente de estado vacío reutilizable �?" Fase 7

import React from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  /** Ícono de Lucide a mostrar (grande, en círculo de color primario claro) */
  icon: LucideIcon;
  /** Título principal del estado vacío */
  title: string;
  /** Descripción explicativa opcional */
  description?: string;
  /** Texto del botón CTA */
  ctaLabel?: string;
  /** URL del botón CTA */
  ctaHref?: string;
  /** Callback alternativo al botón CTA (en vez de href) */
  onCtaClick?: () => void;
  /** Tamaño del ícono: sm=pequeño (para estados inline), md=default, lg=hero */
  size?: 'sm' | 'md' | 'lg';
  /** Clases adicionales para el contenedor */
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  ctaLabel,
  ctaHref,
  onCtaClick,
  size = 'md',
  className = '',
}: EmptyStateProps) {
  // Tamaños adaptativos
  const sizeMap = {
    sm: { container: 'py-8',    iconWrap: 'w-12 h-12', icon: 'w-5 h-5',  title: 'text-sm',  desc: 'text-xs' },
    md: { container: 'py-14',   iconWrap: 'w-16 h-16', icon: 'w-7 h-7',  title: 'text-base',desc: 'text-sm' },
    lg: { container: 'py-20',   iconWrap: 'w-20 h-20', icon: 'w-9 h-9',  title: 'text-lg',  desc: 'text-sm' },
  };
  const s = sizeMap[size];

  return (
    <div className={`flex flex-col items-center justify-center text-center ${s.container} ${className}`}>
      {/* Círculo con ícono */}
      <div
        className={`${s.iconWrap} rounded-full flex items-center justify-center mb-5`}
        style={{ backgroundColor: '#F0F7FD' }}
      >
        <Icon className={`${s.icon}`} style={{ color: '#7CB9E8' }} />
      </div>

      {/* Título */}
      <h3 className={`${s.title} font-semibold text-slate-700 mb-2`}>
        {title}
      </h3>

      {/* Descripción */}
      {description && (
        <p className={`${s.desc} text-slate-400 max-w-xs leading-relaxed mb-6`}>
          {description}
        </p>
      )}

      {/* CTA */}
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5"
          style={{ backgroundColor: '#00275B' }}
        >
          {ctaLabel}
        </Link>
      )}
      {ctaLabel && onCtaClick && (
        <button
          onClick={onCtaClick}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5"
          style={{ backgroundColor: '#00275B' }}
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
}

