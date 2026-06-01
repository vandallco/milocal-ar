// src/components/shared/Toast.tsx
// Sistema de Toast notifications �?" Fase 7: sin dependencias externas
"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

// �"?�"?�"? Tipos �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastContextValue {
  toast: (opts: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

// �"?�"?�"? Context �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
  dismiss: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

// �"?�"?�"? Estilos por variante �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
const VARIANT_STYLES: Record<ToastVariant, {
  bg: string; border: string; iconColor: string; titleColor: string;
  Icon: React.ElementType;
}> = {
  success: {
    bg: '#F0FDF4', border: '#BBF7D0', iconColor: '#059669', titleColor: '#065F46',
    Icon: CheckCircle,
  },
  error: {
    bg: '#FEF2F2', border: '#FECACA', iconColor: '#DC2626', titleColor: '#991B1B',
    Icon: XCircle,
  },
  warning: {
    bg: '#FFFBEB', border: '#FDE68A', iconColor: '#D97706', titleColor: '#92400E',
    Icon: AlertTriangle,
  },
  info: {
    bg: '#EFF6FF', border: '#BFDBFE', iconColor: '#2563EB', titleColor: '#1E40AF',
    Icon: Info,
  },
};

// �"?�"?�"? Componente individual de Toast �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
function ToastItem({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  const v = VARIANT_STYLES[item.variant];
  const { Icon } = v;

  // Entrada con pequeño delay para trigger la animación CSS
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 16);
    return () => clearTimeout(t);
  }, []);

  // Auto-dismiss
  useEffect(() => {
    const duration = item.duration ?? 4000;
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(item.id), 300); // esperar animación salida
    }, duration);
    return () => clearTimeout(t);
  }, [item.id, item.duration, onDismiss]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => onDismiss(item.id), 300);
  };

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        backgroundColor: v.bg,
        borderColor: v.border,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0) scale(1)' : 'translateX(1.5rem) scale(0.97)',
        transition: 'opacity 250ms ease-out, transform 250ms ease-out',
      }}
      className="relative flex items-start gap-3 w-full max-w-sm rounded-xl border p-4 shadow-lg pointer-events-auto"
    >
      {/* Ícono semántico */}
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: v.iconColor }} aria-hidden="true" />

      {/* Texto */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: v.titleColor }}>
          {item.title}
        </p>
        {item.description && (
          <p className="mt-0.5 text-sm text-slate-500 leading-relaxed">
            {item.description}
          </p>
        )}
      </div>

      {/* Botón cerrar */}
      <button
        onClick={handleDismiss}
        className="flex-shrink-0 rounded-lg p-0.5 text-slate-400 hover:text-slate-600 hover:bg-black/5 transition-colors"
        aria-label="Cerrar notificación"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// �"?�"?�"? Provider �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((opts: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-4), { ...opts, id }]); // máx 5 toasts
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {/* Contenedor de toasts: fixed bottom-right, sobre bottom nav */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed z-[99999] flex flex-col gap-2 pointer-events-none"
        style={{
          bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))',
          right: '1rem',
          left: '1rem',
          alignItems: 'flex-end',
        }}
      >
        {toasts.map(item => (
          <ToastItem key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// �"?�"?�"? Hook de conveniencia �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
/**
 * Ejemplo de uso:
 *   const { toast } = useToast();
 *   toast({ variant: 'success', title: 'Guardado', description: 'Los cambios se guardaron correctamente.' });
 */
export { ToastContext };

