// src/hooks/use-back-navigation.ts
"use client";

import { useRouter } from 'next/navigation';

/**
 * Hook personalizado para manejar la navegación hacia atrás de manera inteligente.
 * Si hay historial disponible en el navegador, regresa; de lo contrario, redirige al fallback provisto.
 */
export function useBackNavigation(fallbackHref: string) {
  const router = useRouter();

  function goBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return { goBack };
}

