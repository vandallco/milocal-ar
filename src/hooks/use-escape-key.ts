// src/hooks/use-escape-key.ts
"use client";

import { useEffect } from 'react';

/**
 * Hook utilitario para capturar la tecla Escape y ejecutar una acción (como cerrar un modal).
 */
export function useEscapeKey(callback: () => void, active: boolean = true) {
  useEffect(() => {
    if (!active) return;

    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        callback();
      }
    }

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [callback, active]);
}

