'use client';
import { useState, useEffect } from 'react';

export function useDemoMode() {
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [shouldShow, setShouldShow] = useState(false);
  const [launchDate, setLaunchDate] = useState<Date | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Cargar el estado del banner dismiss
    setBannerDismissed(localStorage.getItem('demo-banner-dismissed') === 'true');

    // 2. Consultar el estado dinámico del backend y la sesión del usuario
    Promise.all([
      fetch('/api/demo-config').then(r => r.json()).catch(() => ({ demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === 'true', shouldShow: process.env.NEXT_PUBLIC_DEMO_MODE === 'true', launchDate: process.env.NEXT_PUBLIC_LAUNCH_DATE })),
      fetch('/api/auth/session').then(r => r.json()).catch(() => null)
    ])
      .then(([config, session]) => {
        setIsDemoMode(config.demoMode);
        setShouldShow(config.shouldShow);
        setLaunchDate(config.launchDate ? new Date(config.launchDate) : null);
        setIsAdmin(session?.user?.role === 'ADMIN');
      })
      .catch((err) => {
        console.error('Error al cargar config de modo demo:', err);
        // Fallback a variables de entorno en caso de error
        setIsDemoMode(process.env.NEXT_PUBLIC_DEMO_MODE === 'true');
        const envDate = process.env.NEXT_PUBLIC_LAUNCH_DATE;
        setLaunchDate(envDate ? new Date(envDate) : null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const dismissBanner = () => {
    localStorage.setItem('demo-banner-dismissed', 'true');
    setBannerDismissed(true);
  };

  const isActionDisabled = (action: string): boolean => {
    if (isAdmin) return false;
    if (!isDemoMode || !shouldShow) return false;
    
    const writeActions = [
      'offers.create', 'offers.edit', 'offers.delete',
      'reservations.create', 'reservations.cancel',
      'credits.purchase', 'profile.update',
      'admin.any', 'mayorista.any'
    ];
    return writeActions.some(a => action.startsWith(a));
  };

  return { 
    isDemoMode, 
    shouldShow, 
    launchDate, 
    isAdmin, 
    isActionDisabled, 
    bannerDismissed, 
    dismissBanner,
    loading 
  };
}

