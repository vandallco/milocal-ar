import { useCallback } from 'react';
import { logger } from '@/lib/client-logger';


export function useVoiceSynthesis() {
  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    // Reglas de horario nocturno para silenciar la app (configurable por usuario en un sistema real)
    const hour = new Date().getHours();
    if (hour >= 22 || hour < 7) {
      logger.info("Modo nocturno: Saltando sintesis de voz.");
      return; 
    }

    // Regla de longitud: no hablar si es muy largo (+ de 150 palabras)
    if (text.split(' ').length > 150) {
      return;
    }

    // Vibrar antes de hablar (feedback táctil)
    if (navigator.vibrate) {
      navigator.vibrate([200]);
    }

    window.speechSynthesis.cancel(); // Parar lo anterior
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-AR';
    utterance.rate = 1.0;
    
    window.speechSynthesis.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  return { speak, stop };
}

