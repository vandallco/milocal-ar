// ACTUALIZADO - v9.0 Fase 7: Sidebar colapsable, unified colors, drawer tablet, user footer
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Tag, 
  LayoutGrid, 
  Package, 
  BarChart3, 
  Megaphone,
  User,
  Users,
  FileText,
  Globe,
  MessageSquare,
  ShoppingCart,
  Factory,
  TrendingUp,
  MessageCircle,
  Zap,
  Calendar,
  Store,
  CreditCard,
  MoreHorizontal,
  Activity,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Settings,
} from 'lucide-react';
import ProvinceGate from '@/components/shared/ProvinceGate';
import UniversalHeader from '@/components/shared/UniversalHeader';
import { ROLE_COLORS } from '@/lib/roleColors';
import Breadcrumbs from '@/components/shared/Breadcrumbs';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: 'MINORISTA' | 'MAYORISTA' | 'FABRICA' | 'ADMIN';
  userName?: string;
  userCity?: string;
  currentUser?: any;
  isDemoMode?: boolean;
}

import DemoBanner from '@/components/shared/DemoBanner';

// Iniciales del nombre para avatar
function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase();
}

// Etiqueta de rol legible
const ROLE_LABELS: Record<string, string> = {
  MINORISTA: 'Minorista',
  MAYORISTA: 'Mayorista',
  FABRICA: 'Fábrica',
  ADMIN: 'Administrador',
};

export default function DashboardLayout({ 
  children, 
  role, 
  userName = 'Usuario', 
  userCity,
  currentUser,
  isDemoMode = false
}: DashboardLayoutProps) {

  const pathname = usePathname();
  const roleColors = ROLE_COLORS[role];
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Estado del sidebar: expandido (260px), colapsado (72px)
  const [collapsed, setCollapsed] = useState(false);
  // Estado del drawer de tablet (768-1024px)
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Hook de accesibilidad para atrapar foco y cerrar con Escape
  const drawerRef = useFocusTrap(drawerOpen);
  useEscapeKey(() => setDrawerOpen(false), drawerOpen);

  // �"?�"? Definición de nav items por rol �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  let navItems: NavItem[] = [];
  if (role === 'MINORISTA') {
    navItems = [
      { label: 'Inicio',           href: '/minorista',                icon: <Home className="w-5 h-5" /> },
      { label: 'Categorías',       href: '/minorista/categorias',     icon: <LayoutGrid className="w-5 h-5" /> },
      { label: 'Mayoristas',       href: '/minorista/mayoristas',     icon: <Store className="w-5 h-5" /> },
      { label: 'Pedidos',          href: '/minorista/pedidos',        icon: <ShoppingCart className="w-5 h-5" /> },
      { label: 'Lista de Compras', href: '/minorista/lista-compras',  icon: <FileText className="w-5 h-5" /> },
      { label: 'Mensajes',         href: '/mensajes',                 icon: <MessageSquare className="w-5 h-5" /> },
    ];
  } else if (role === 'MAYORISTA') {
    navItems = [
      { label: 'Inicio',       href: '/mayorista',              icon: <Home className="w-5 h-5" /> },
      { label: 'Inventario',   href: '/mayorista/inventario',   icon: <Package className="w-5 h-5" /> },
      { label: 'Pedidos',      href: '/mayorista/pedidos',      icon: <ShoppingCart className="w-5 h-5" /> },
      { label: 'Mis Ventas',   href: '/mayorista/ventas',       icon: <TrendingUp className="w-5 h-5" /> },
      { label: 'Estadísticas', href: '/mayorista/estadisticas', icon: <BarChart3 className="w-5 h-5" /> },
      { label: 'Mi Tienda',    href: '/mayorista/tienda',       icon: <Store className="w-5 h-5" /> },
      { label: 'Créditos',     href: '/mayorista/creditos',     icon: <CreditCard className="w-5 h-5" /> },
      { label: 'Mensajes',     href: '/mensajes',               icon: <MessageSquare className="w-5 h-5" /> },
    ];
  } else if (role === 'FABRICA') {
    navItems = [
      { label: 'Dashboard',    href: '/fabrica',              icon: <Factory className="w-5 h-5" /> },
      { label: 'Catálogo',     href: '/fabrica/catalogo',     icon: <Package className="w-5 h-5" /> },
      { label: 'Pedidos',      href: '/fabrica/pedidos',      icon: <ShoppingCart className="w-5 h-5" /> },
      { label: 'Estadísticas', href: '/fabrica/estadisticas', icon: <TrendingUp className="w-5 h-5" /> },
      { label: 'Mensajes',     href: '/mensajes',             icon: <MessageCircle className="w-5 h-5" /> },
    ];
  } else if (role === 'ADMIN') {
    navItems = [
      { label: 'Dashboard', href: '/admin',           icon: <Home className="w-5 h-5" /> },
      { label: 'Usuarios',  href: '/admin/usuarios',  icon: <Users className="w-5 h-5" /> },
      { label: 'Reportes',  href: '/admin/reportes',  icon: <FileText className="w-5 h-5" /> },
      { label: 'Geografía', href: '/admin/geografia', icon: <Globe className="w-5 h-5" /> },
      { label: 'Monitoreo', href: '/admin/monitoreo', icon: <Activity className="w-5 h-5" /> },
    ];
  }

  const PRIMARY_NAV_COUNT = 4;
  const primaryItems = navItems.slice(0, PRIMARY_NAV_COUNT);
  const overflowItems = navItems.slice(PRIMARY_NAV_COUNT);

  // �"?�"? Componente NavLink reutilizable �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  function NavLink({ item, compact = false }: { item: NavItem; compact?: boolean }) {
    const isActive = pathname === item.href || (item.href !== '/' + role.toLowerCase() && pathname.startsWith(item.href + '/'));
    return (
      <Link
        href={item.href}
        onClick={() => setDrawerOpen(false)}
        title={compact ? item.label : undefined}
        className={[
          'flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 relative',
          compact ? 'justify-center px-0' : '',
          isActive
            ? 'bg-[#00275B] text-white shadow-sm border-l-4 border-[#7CB9E8] pl-2'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        ].join(' ')}
      >
        <span className={`flex-shrink-0 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
          {item.icon}
        </span>
        {!compact && (
          <span className="truncate">{item.label}</span>
        )}
      </Link>
    );
  }

  // �"?�"? Sidebar interno (compartido entre desktop y drawer) �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
  function SidebarContent({ compact = false }: { compact?: boolean }) {
    return (
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-5 border-b border-slate-100 ${compact ? 'justify-center px-2' : ''}`}>
          <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center bg-[#00275B]">
            <span className="text-white font-black text-xs italic">ML</span>
          </div>
          {!compact && (
            <span className="text-base font-black tracking-tighter text-[#00275B] italic uppercase">
              MiLocal<span className="text-[#FF5C39]">.Ar</span>
            </span>
          )}
        </div>

        {/* Nav items */}
        <nav className={`flex-1 overflow-y-auto scrollbar-hide py-4 ${compact ? 'px-2' : 'px-3'} space-y-1`}>
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} compact={compact} />
          ))}
        </nav>

        {/* Footer: perfil + colapsar */}
        <div className={`border-t border-slate-100 ${compact ? 'px-2 py-4' : 'px-3 py-4'} space-y-2`}>
          {/* Link a perfil */}
          <Link
            href="/shared/profile"
            onClick={() => setDrawerOpen(false)}
            title={compact ? `${userName} · ${ROLE_LABELS[role] ?? role}` : undefined}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 text-slate-600 hover:bg-slate-100 ${compact ? 'justify-center px-0' : ''}`}
          >
            {/* Avatar con iniciales */}
            <div
              className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: '#00275B' }}
            >
              {getInitials(userName)}
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{userName.split(' ')[0]}</p>
                <p className="text-xs text-slate-400">{ROLE_LABELS[role] ?? role}</p>
              </div>
            )}
          </Link>

          {/* Botón colapsar (solo en desktop, solo cuando no es compact) */}
          {!compact && (
            <button
              onClick={() => setCollapsed(true)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all duration-200"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Colapsar menú</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-[#F8FAFC] antialiased">
      <DemoBanner />
      <UniversalHeader
        role={role}
        userName={userName}
        onMenuClick={() => setDrawerOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden" style={{ paddingTop: 'calc(3.5rem + env(safe-area-inset-top, 0px))' }}>

        {/* �"?�"? SIDEBAR DESKTOP (>1024px): expandido o colapsado �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"? */}
        <aside
          className={[
            'hidden lg:flex flex-col bg-white border-r border-slate-100',
            'h-[calc(100dvh-56px)] sticky top-0 z-30 shrink-0',
            'transition-all duration-300 ease-in-out overflow-hidden',
            collapsed ? 'w-[72px]' : 'w-[260px]',
          ].join(' ')}
        >
          {collapsed ? (
            // Vista colapsada: solo íconos
            <div className="flex flex-col h-full">
              {/* Logo mini */}
              <div className="flex justify-center px-2 py-5 border-b border-slate-100">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#00275B]">
                  <span className="text-white font-black text-xs italic">ML</span>
                </div>
              </div>
              {/* Íconos nav */}
              <nav className="flex-1 overflow-y-auto scrollbar-hide py-4 px-2 space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href || (item.href !== '/' + role.toLowerCase() && pathname.startsWith(item.href + '/'));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={[
                        'flex items-center justify-center w-full h-10 rounded-xl transition-all duration-200',
                        isActive
                          ? 'bg-[#00275B] text-white shadow-sm'
                          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
                      ].join(' ')}
                    >
                      {item.icon}
                    </Link>
                  );
                })}
              </nav>
              {/* Botón expandir */}
              <div className="px-2 py-4 border-t border-slate-100">
                <button
                  onClick={() => setCollapsed(false)}
                  title="Expandir menú"
                  className="w-full flex items-center justify-center h-10 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all duration-200"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <SidebarContent compact={false} />
          )}
        </aside>

        {/* �"?�"? DRAWER TABLET (768-1024px): overlay slide-from-left �"?�"?�"?�"?�"?�"?�"?�"?�"? */}
        <>
          {/* Overlay */}
          {drawerOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
          )}
          {/* Drawer panel */}
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className={[
              'lg:hidden fixed top-0 left-0 h-full w-[260px] bg-white z-50 shadow-xl',
              'transition-transform duration-300 ease-out',
              drawerOpen ? 'translate-x-0' : '-translate-x-full',
            ].join(' ')}
            style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
          >
            {/* Botón cerrar */}
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent compact={false} />
          </div>
        </>

        {/* �"?�"? CONTENIDO PRINCIPAL �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"? */}
        <main className="flex-1 relative overflow-y-auto overflow-x-hidden bg-slate-50/50 scroll-smooth">
          <div
            className="max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 relative z-10"
            style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <Breadcrumbs />
            <div className="h-3" />
            <ProvinceGate userCity={userCity} userRole={role}>
              {children}
            </ProvinceGate>
          </div>

          {/* Decoración de fondo sutil */}
          <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-br from-slate-200/10 to-transparent pointer-events-none -z-10" />
          <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-gradient-to-tr from-slate-200/10 to-transparent pointer-events-none -z-10" />
        </main>
      </div>

      {/* �"?�"? BOTTOM NAV MOBILE (<768px): sin cambios �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"? */}
      {(() => {
        return (
          <div className="md:hidden fixed bottom-4 left-4 right-4 z-[9999]">
            <div
              className="flex items-center justify-around bg-white/95 backdrop-blur-lg rounded-2xl shadow-lg border border-slate-100 px-2 py-2"
              style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
            >
              {primaryItems.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`
                      flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] min-h-[44px]
                      transition-all duration-200
                      ${isActive
                        ? `${roleColors.bg} text-white`
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                      }
                    `}
                  >
                    <div className="w-5 h-5 flex items-center justify-center">
                      {item.icon}
                    </div>
                    <span className="text-[10px] font-semibold leading-tight">{item.label.split(' ')[0]}</span>
                  </Link>
                );
              })}

              {/* Botón "Más" */}
              {overflowItems.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                    className={`
                      flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] min-h-[44px]
                      transition-all duration-200
                      ${moreMenuOpen
                        ? `${roleColors.bg} text-white`
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                      }
                    `}
                  >
                    <MoreHorizontal className="w-5 h-5" />
                    <span className="text-[10px] font-semibold leading-tight">Más</span>
                  </button>

                  {moreMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMoreMenuOpen(false)} />
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                        {overflowItems.map((item) => {
                          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMoreMenuOpen(false)}
                              className={`
                                flex items-center gap-3 px-4 py-3 min-h-[44px] transition-colors
                                ${isActive
                                  ? `${roleColors.bg}/10 ${roleColors.text}`
                                  : 'text-slate-600 hover:bg-slate-50'
                                }
                              `}
                            >
                              <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                                {item.icon}
                              </div>
                              <span className="text-sm font-medium">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Perfil siempre visible */}
              <Link
                href="/shared/profile"
                className="flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] min-h-[44px] text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all duration-200"
              >
                <User className="w-5 h-5" />
                <span className="text-[10px] font-semibold leading-tight">Perfil</span>
              </Link>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

