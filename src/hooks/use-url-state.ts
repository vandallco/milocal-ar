// src/hooks/use-url-state.ts
"use client";

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback } from 'react';

/**
 * Hook personalizado para sincronizar un estado con un parámetro de consulta en la URL.
 * Permite la lectura y escritura bidireccional de forma reactiva y shallow.
 */
export function useUrlState<T extends string = string>(
  key: string,
  defaultValue: T
): [T, (newValue: T | null) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Obtener el valor actual de la URL o usar el valor por defecto
  const value = (searchParams.get(key) as T) || defaultValue;

  // Actualizar el parámetro de la URL
  const setValue = useCallback(
    (newValue: T | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (newValue !== null && newValue !== '' && newValue !== defaultValue) {
        params.set(key, newValue);
      } else {
        params.delete(key);
      }
      
      // Reemplazamos la URL actual sin recargar la página y manteniendo el scroll
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, router, pathname, key, defaultValue]
  );

  return [value, setValue];
}

