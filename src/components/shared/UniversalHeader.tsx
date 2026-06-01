// ACTUALIZADO - v9.0 (Fase 5.1: header dinámico + carrito condicional)
"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HelpCircle, ShoppingCart, User, Menu, Search, X } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import NotificationBell from '@/components/shared/NotificationBell';
import SearchBar from '@/components/search/SearchBar';
import { useSessionCountdown } from '@/hooks/use-session-countdown';

interface UniversalHeaderProps {
  role: 'MINORISTA' | 'MAYORISTA' | 'FABRICA' | 'ADMIN';
  userName: string;
  /** Callback para abrir el drawer del sidebar en tablet */
  onMenuClick?: () => void;
}


// Mapa de pathnames �?' nombres de sección legibles
const SECTION_NAMES: Record<string, string> = {
  // Mayorista
  '/mayorista': 'Inicio',
  '/mayorista/inventario': 'Inventario',
  '/mayorista/pedidos': 'Pedidos',
  '/mayorista/ventas': 'Ventas',
  '/mayorista/estadisticas': 'Estadísticas',
  '/mayorista/tienda': 'Mi Tienda',
  '/mayorista/tienda/editar': 'Editar Tienda',
  '/mayorista/tienda/estadisticas': 'Estadísticas de Tienda',
  '/mayorista/creditos': 'Créditos',
  '/mayorista/mensajes': 'Mensajes',
  '/mayorista/ofertas': 'Ofertas',
  '/mayorista/inventario/fabricas': 'Fábricas',
  '/mayorista/inventario/fabricas/ordenes': '�"rdenes Fábrica',
  // Minorista
  '/minorista': 'Inicio',
  '/minorista/ofertas': 'Ofertas',
  '/minorista/categorias': 'Categorías',
  '/minorista/pedidos': 'Pedidos',
  '/minorista/reservas': 'Reservas',
  '/minorista/compras': 'Lista de Compras',
  '/minorista/mensajes': 'Mensajes',
  '/minorista/mayoristas': 'Mayoristas',
  '/minorista/tienda': 'Tienda',
  // Fábrica
  '/fabrica': 'Dashboard',
  '/fabrica/catalogo': 'Catálogo',
  '/fabrica/pedidos': 'Pedidos',
  '/fabrica/estadisticas': 'Estadísticas',
  '/fabrica/mensajes': 'Mensajes',
  // Admin
  '/admin': 'Dashboard',
  '/admin/usuarios': 'Usuarios',
  '/admin/reportes': 'Reportes',
  '/admin/geografia': 'Geografía',
  '/admin/creditos': 'Créditos',
  // Compartido
  '/shared/profile': 'Mi Perfil',
  '/ayuda': 'Ayuda',
};

function getSectionName(pathname: string): string {
  // Buscar coincidencia exacta primero
  if (SECTION_NAMES[pathname]) return SECTION_NAMES[pathname];
  // Buscar por prefijo (ej: /mayorista/inventario/xxx �?' "Inventario")
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length >= 2) {
    const prefix = '/' + segments[0] + '/' + segments[1];
    if (SECTION_NAMES[prefix]) return SECTION_NAMES[prefix];
  }
  // Fallback: primera sección capitalizada
  if (segments.length >= 1) {
    const sec = segments[1] || segments[0];
    return sec.charAt(0).toUpperCase() + sec.slice(1);
  }
  return 'Inicio';
}

export default function UniversalHeader({ role, userName, onMenuClick }: UniversalHeaderProps) {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = React.useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const items = useCartStore(state => state.items);
  const wholesalerCount = isMounted ? new Set(items.map(i => i.wholesalerId)).size : 0;
  const { minutes, seconds, isWarning, isCritical, remaining } = useSessionCountdown(role);

  const sectionName = getSectionName(pathname);

  // MINORISTA/MAYORISTA: carrito SOLO si hay items
  const showCart = wholesalerCount > 0 && (role === 'MINORISTA' || role === 'MAYORISTA');

  // Si la búsqueda móvil está abierta, mostrar cabecera alternativa a pantalla completa
  if (isMobileSearchOpen) {
    return (
      <div className="h-14 bg-white/95 backdrop-blur-md border-b border-slate-100 flex items-center gap-3 px-4 fixed top-0 left-0 right-0 z-[9999] safe-top animate-in fade-in duration-200">
        <SearchBar isInlineHeader className="flex-1" />
        <button 
          onClick={() => setIsMobileSearchOpen(false)}
          className="p-2 text-slate-500 hover:text-slate-800 transition-colors"
          aria-label="Cerrar búsqueda"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <header className="h-14 bg-white/90 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-4 md:px-6 fixed top-0 left-0 right-0 z-[9999] safe-top">
      
      {/* IZQUIERDA: Hamburger (solo en tablet <1024px) + Logo */}
      <div className="flex items-center gap-3">
        {/* Botón hamburger para abrir drawer en tablet (768-1024px) */}
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <Link href={`/${role.toLowerCase()}`} className="flex items-center gap-3 group shrink-0">
          <div className="relative flex items-center justify-center">
            <img 
              src="/logo-milocal.png" 
              alt="MiLocal.Ar" 
              className="h-8 w-8 object-contain transition-transform group-hover:scale-105 mix-blend-multiply" 
            />
          </div>
          <span className="text-xl font-black tracking-tighter text-[#00275B] flex items-center italic uppercase hidden sm:flex">
            MiLocal<span className="text-[#FF5C39]">.Ar</span>
          </span>
        </Link>
      </div>

      {/* CENTRO: SearchBar en desktop, Nombre de sección en móvil */}
      <div className="hidden md:block w-full max-w-xs lg:max-w-md mx-4">
        <SearchBar isInlineHeader />
      </div>

      <div className="md:hidden absolute left-1/2 -translate-x-1/2">
        <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 py-2 px-4 rounded-full">
          {sectionName}
        </span>
      </div>

      {/* DERECHA: Iconos */}
      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        
        {/* Session Countdown Pill */}
        {isMounted && (role === 'MAYORISTA' || role === 'ADMIN') && remaining > 0 && (
          <div className={[
            "px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm border",
            isCritical 
              ? "bg-rose-50 border-rose-200 text-rose-600 animate-pulse" 
              : isWarning 
                ? "bg-amber-50 border-amber-200 text-amber-600 animate-pulse" 
                : "bg-slate-50 border-slate-200 text-slate-500"
          ].join(' ')}>
            <span className={[
              "w-2 h-2 rounded-full",
              isCritical ? "bg-rose-500" : isWarning ? "bg-amber-500" : "bg-emerald-500"
            ].join(' ')} />
            <span>Sesión: {minutes}:{seconds.toString().padStart(2, '0')}</span>
          </div>
        )}

        {/* Botón de búsqueda móvil */}
        <button
          onClick={() => setIsMobileSearchOpen(true)}
          className="md:hidden p-2 text-slate-500 hover:text-slate-800 transition-colors"
          aria-label="Buscar productos"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Carrito: MINORISTA siempre si hay items, MAYORISTA solo si hay items (compra a fábrica) */}
        {showCart && (
          <Link 
            href={role === 'MAYORISTA' ? "/mayorista/inventario" : "/minorista/pedidos"} 
            className="p-2 relative transition-all duration-500 rounded-xl text-[#7CB9E8] bg-[#7CB9E8]/10 animate-pulse"
          >
            <ShoppingCart className="w-5 h-5 fill-current" />
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#7CB9E8] text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-white shadow-lg">
              {wholesalerCount}
            </span>
          </Link>
        )}

        <NotificationBell />
        
        <Link 
          href={`/ayuda?role=${role}`} 
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all hidden sm:flex"
          aria-label="Ayuda"
        >
          <HelpCircle className="w-5 h-5" />
        </Link>

        <Link href="/shared/profile" className="flex items-center gap-2 pl-2 border-l border-slate-100 ml-1 group">
          {/* Avatar con iniciales */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 transition-opacity group-hover:opacity-80"
            style={{ backgroundColor: '#00275B' }}
          >
            {userName
              .split(' ')
              .slice(0, 2)
              .map(n => n[0])
              .join('')
              .toUpperCase() || <User className="w-4 h-4" />}
          </div>
          <span className="hidden lg:inline text-xs font-semibold text-slate-600 max-w-[80px] truncate">
            {userName.split(' ')[0]}
          </span>
        </Link>
      </div>
    </header>
  );
}

