'use client';

import { useEffect } from 'react';

export default function PWARegister() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {


          // Escuchar actualizaciones del Service Worker
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (
                  newWorker.state === 'activated' &&
                  navigator.serviceWorker.controller
                ) {
                  // Nueva versión de la app disponible
                  console.info('Nueva versión de MiLocal.Ar disponible. Reinicie para actualizar.');
                }
              });
            }
          });
        })
        .catch((error) => {
          console.warn('Registro de SW fallido:', error);
        });
    }
  }, []);

  return null;
}

