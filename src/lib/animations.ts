// src/lib/animations.ts
// Configuración de variantes de Framer Motion que respetan la preferencia 'prefers-reduced-motion'

export const isReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export const getDuration = (duration: number): number => {
  return isReducedMotion() ? 0 : duration;
};

// Animación de entrada por opacidad
export const fadeIn = {
  hidden: { opacity: 0 },
  visible: (custom: { duration?: number } = {}) => ({
    opacity: 1,
    transition: { duration: getDuration(custom.duration ?? 0.3) }
  })
};

// Entrada suave hacia arriba (ideal para listas y elementos de grilla)
export const slideUp = {
  hidden: { opacity: 0, y: 15 },
  visible: (custom: { duration?: number; delay?: number } = {}) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: getDuration(custom.duration ?? 0.35),
      delay: custom.delay ?? 0,
      ease: [0.215, 0.610, 0.355, 1.0]
    }
  })
};

// Animación de escala progresiva (para popups y modals)
export const scaleUp = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: (custom: { duration?: number } = {}) => ({
    opacity: 1,
    scale: 1,
    transition: {
      duration: getDuration(custom.duration ?? 0.3),
      type: 'spring',
      stiffness: 350,
      damping: 26
    }
  })
};

// Contenedor para animar hijos en secuencia escalonada (staggered)
export const staggerContainer = {
  hidden: { opacity: 1 },
  visible: (custom: { staggerChildren?: number; delayChildren?: number } = {}) => ({
    opacity: 1,
    transition: {
      staggerChildren: getDuration(custom.staggerChildren ?? 0.06),
      delayChildren: custom.delayChildren ?? 0
    }
  })
};

// Entrada lateral derecha para notificaciones push-style
export const slideInRight = {
  hidden: { opacity: 0, x: 40 },
  visible: (custom: { duration?: number } = {}) => ({
    opacity: 1,
    x: 0,
    transition: { duration: getDuration(custom.duration ?? 0.3), ease: 'easeOut' }
  }),
  exit: (custom: { duration?: number } = {}) => ({
    opacity: 0,
    x: 40,
    transition: { duration: getDuration(custom.duration ?? 0.2), ease: 'easeIn' }
  })
};

