// src/components/shared/Breadcrumbs.tsx
"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
}

const BREADCRUMB_MAP: Record<string, string> = {
  '/mayorista/inventario': 'Inventario',
  '/mayorista/pedidos': 'Pedidos',
  '/mayorista/ventas': 'Ventas',
  '/mayorista/tienda/editar': 'Editar Tienda',
  '/mayorista/tienda/estadisticas': 'Estadísticas de Tienda',
  '/minorista/categorias': 'Categorías',
  '/minorista/mayoristas': 'Mayoristas',
  '/minorista/pedidos': 'Pedidos',
  '/minorista/reservas': 'Reservas',
  '/fabrica/catalogo': 'Catálogo',
  '/fabrica/pedidos': 'Pedidos',
  '/fabrica/estadisticas': 'Estadísticas',
};

export default function Breadcrumbs({ items: customItems }: BreadcrumbsProps) {
  const pathname = usePathname();

  // No mostrar en landing, auth ni páginas de error genéricas
  if (!pathname || pathname === '/' || pathname.startsWith('/login') || pathname.startsWith('/register') || pathname === '/not-found') {
    return null;
  }

  // Dividir pathname en segmentos
  const segments = pathname.split('/').filter(Boolean);

  // Si tiene un solo segmento (ej: /minorista, /mayorista), es la raíz del rol y no se muestran breadcrumbs
  if (segments.length <= 1 && !customItems) {
    return null;
  }

  let items: BreadcrumbItem[] = [];

  if (customItems) {
    items = customItems;
  } else {
    // Generar breadcrumbs automáticamente basados en el path
    // Añadimos el inicio del rol correspondiente
    const roleSegment = segments[0]; // minorista, mayorista, fabrica
    const roleLabel = roleSegment.charAt(0).toUpperCase() + roleSegment.slice(1);
    
    items.push({
      label: roleLabel,
      href: `/${roleSegment}`,
    });

    let currentPath = `/${roleSegment}`;

    for (let i = 1; i < segments.length; i++) {
      const segment = segments[i];
      currentPath += `/${segment}`;
      
      const mappedLabel = BREADCRUMB_MAP[currentPath];
      
      // Si está en el mapa, usamos esa etiqueta; de lo contrario capitalizamos el segmento
      const label = mappedLabel || (segment.charAt(0).toUpperCase() + segment.slice(1));
      
      // El último segmento no lleva href
      const isLast = i === segments.length - 1;

      items.push({
        label,
        href: isLast ? undefined : currentPath,
      });
    }
  }

  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-2 text-xs py-2 px-1">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;

        return (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-slate-300 font-normal mx-0.5" aria-hidden="true">/</span>}
            {isLast || !item.href ? (
              <span className="text-slate-900 font-medium truncate" aria-current="page">
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="text-slate-500 hover:text-slate-900 transition-colors font-normal"
              >
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

