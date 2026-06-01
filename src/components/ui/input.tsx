// src/components/ui/input.tsx
// Input rediseñado �?" Fase 7: focus ring azul, bordes suaves, transición
import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Label visual del campo (opcional si el label se maneja fuera) */
  label?: string;
  /** Mensaje de error debajo del input */
  error?: string;
  /** Ícono de Lucide a la izquierda del input */
  leftIcon?: React.ReactNode;
}

export function Input({ className = '', label, error, leftIcon, id, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-slate-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          className={[
            // Base
            'flex w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900',
            // Placeholder
            'placeholder:text-slate-400',
            // Focus: ring azul celeste
            'focus:outline-none focus:border-[#7CB9E8] focus:ring-2 focus:ring-[#7CB9E8]/30',
            // Estado error
            error ? 'border-red-400 focus:border-red-400 focus:ring-red-300/30' : '',
            // Disabled
            'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
            // Transición suave
            'transition-all duration-200 ease-out',
            // Ícono izquierdo: ajustar padding
            leftIcon ? 'pl-10' : '',
            // File input reset
            'file:border-0 file:bg-transparent file:text-sm file:font-medium',
            className,
          ].filter(Boolean).join(' ')}
          {...props}
        />
      </div>
      {error && (
        <p className="text-sm text-red-600 flex items-center gap-1">
          <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1zm0 8.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm.5-4.5a.5.5 0 0 0-1 0v3a.5.5 0 0 0 1 0V5z"/>
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

