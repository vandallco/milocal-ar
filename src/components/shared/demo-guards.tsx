'use client';
import { useDemoMode } from '@/hooks/use-demo-mode';

export function DemoOnly({ children }: { children: React.ReactNode }) {
  const { isDemoMode } = useDemoMode();
  return isDemoMode ? <>{children}</> : null;
}

export function ProductionOnly({ children }: { children: React.ReactNode }) {
  const { isDemoMode } = useDemoMode();
  return !isDemoMode ? <>{children}</> : null;
}

export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useDemoMode();
  return isAdmin ? <>{children}</> : null;
}

