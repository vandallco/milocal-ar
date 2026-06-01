export const metadata = {
  title: 'Sin conexión �?" MiLocal.Ar',
  description: 'Página de fallback cuando no hay conexión a internet disponible.',
};

export default function OfflineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

