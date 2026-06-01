// src/components/ui/button.tsx
// Botón base rediseñado �?" Fase 7: variantes completas y estado loading
import React from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'default';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Ícono opcional a la izquierda del texto */
  leftIcon?: React.ReactNode;
  /** Ícono opcional a la derecha del texto */
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  // Botón principal �?" azul marino #00275B
  primary:   'bg-[#00275B] text-white hover:bg-[#003A7D] active:bg-[#001B3D] shadow-sm hover:shadow-md',
  // Botón secundario �?" borde azul, texto azul
  secondary: 'bg-transparent border-2 border-[#00275B] text-[#00275B] hover:bg-[#F0F7FD] active:bg-[#D6EAFA]',
  // Botón ghost �?" sin borde
  ghost:     'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200',
  // Botón danger �?" rojo semántico
  danger:    'bg-[#DC2626] text-white hover:bg-[#B91C1C] active:bg-[#991B1B] shadow-sm hover:shadow-md',
  // Alias para shadcn compatibility
  outline:   'bg-transparent border border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400',
  default:   'bg-[#00275B] text-white hover:bg-[#003A7D] active:bg-[#001B3D] shadow-sm hover:shadow-md',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm:   'h-8 px-3 text-xs gap-1.5',
  md:   'h-10 px-4 text-sm gap-2',
  lg:   'h-12 px-6 text-base gap-2.5',
  icon: 'h-10 w-10 p-0 flex-shrink-0',
};

export function Button({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      className={[
        // Base
        'inline-flex items-center justify-center font-semibold rounded-xl',
        'transition-all duration-200 ease-out',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CB9E8] focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        // Variante
        variantStyles[variant] ?? variantStyles.primary,
        // Tamaño
        sizeStyles[size],
        className,
      ].join(' ')}
      disabled={isDisabled}
      {...props}
    >
      {/* Estado loading */}
      {loading && (
        <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" aria-hidden="true" />
      )}
      {/* Ícono izquierdo (si no está cargando) */}
      {!loading && leftIcon && (
        <span className="flex-shrink-0">{leftIcon}</span>
      )}
      {/* Contenido */}
      {children}
      {/* Ícono derecho */}
      {!loading && rightIcon && (
        <span className="flex-shrink-0">{rightIcon}</span>
      )}
    </button>
  );
}

