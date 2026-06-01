import { prisma } from './dal/catalog';

// En el cliente o como fallback de entorno
export function isDemoModeEnv(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

export function getLaunchDateEnv(): Date | null {
  const date = process.env.NEXT_PUBLIC_LAUNCH_DATE;
  if (!date) return null;
  return new Date(date);
}

/**
 * Obtiene la configuración de modo demo dinámica (DB con fallback a Env)
 */
export async function getDemoConfig(): Promise<{ demoMode: boolean; launchDate: Date | null }> {
  if (typeof window !== 'undefined' && !process.env.VITEST && process.env.NODE_ENV !== 'test') {
    return {
      demoMode: isDemoModeEnv(),
      launchDate: getLaunchDateEnv(),
    };
  }

  try {
    const [demoConfig, launchConfig] = await Promise.all([
      prisma.systemConfig.findUnique({ where: { key: 'demo_mode' } }),
      prisma.systemConfig.findUnique({ where: { key: 'launch_date' } }),
    ]);

    const demoMode = demoConfig ? demoConfig.value === 'true' : isDemoModeEnv();
    const launchDate = launchConfig && launchConfig.value ? new Date(launchConfig.value) : getLaunchDateEnv();

    return { demoMode, launchDate };
  } catch (err) {
    console.error('Error al leer configuraciones de modo demo en la DB, usando variables de entorno:', err);
    return {
      demoMode: isDemoModeEnv(),
      launchDate: getLaunchDateEnv(),
    };
  }
}

export async function isDemoMode(): Promise<boolean> {
  const config = await getDemoConfig();
  return config.demoMode;
}

export async function isLaunchPassed(): Promise<boolean> {
  const config = await getDemoConfig();
  if (!config.launchDate) return false;
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const launch = new Date(config.launchDate);
  launch.setHours(0, 0, 0, 0);

  return new Date() >= launch;
}

export async function shouldShowDemoMode(): Promise<boolean> {
  const isDemo = await isDemoMode();
  const launchPassed = await isLaunchPassed();
  return isDemo && !launchPassed;
}

/**
 * Determina si una acción de escritura debe desactivarse en modo demo
 */
export async function isActionDisabled(action: string, isAdmin: boolean): Promise<boolean> {
  if (isAdmin) return false;
  const showDemo = await shouldShowDemoMode();
  if (!showDemo) return false;

  const writeActions = [
    'offers.create', 'offers.edit', 'offers.delete',
    'reservations.create', 'reservations.cancel',
    'credits.purchase', 'profile.update',
    'admin.any', 'mayorista.any'
  ];
  return writeActions.some(a => action.startsWith(a));
}

