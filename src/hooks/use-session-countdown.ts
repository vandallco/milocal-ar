'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Hook de React para manejar el countdown de expiración de sesión en tiempo real.
 * Se actualiza en cada cambio de ruta (cuando el proxy refresca la inactividad).
 */
export function useSessionCountdown(role: string) {
  const pathname = usePathname();
  const [remaining, setRemaining] = useState<number | null>(null);

  const fetchRemaining = async () => {
    try {
      const res = await fetch('/api/session-check/status');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setRemaining(data.remainingMs);
        }
      }
    } catch (e) {
      console.error('[Countdown Hook Error]', e);
    }
  };

  useEffect(() => {
    if (role === 'MAYORISTA' || role === 'ADMIN') {
      fetchRemaining();
    }
  }, [pathname, role]);

  useEffect(() => {
    if (remaining === null || remaining <= 0) return;

    const timer = setInterval(() => {
      setRemaining(prev => {
        if (prev === null || prev <= 1000) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remaining]);

  if (remaining === null) {
    return { remaining: 0, minutes: 0, seconds: 0, isWarning: false, isCritical: false };
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const isWarning = minutes < 5;
  const isCritical = minutes < 2;

  return { remaining, minutes, seconds, isWarning, isCritical };
}

