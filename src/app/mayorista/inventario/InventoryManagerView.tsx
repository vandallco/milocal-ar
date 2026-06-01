"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Package, Search, AlertTriangle, Plus, Minus, Filter, Upload, X, ArrowUpDown } from 'lucide-react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';
import { bulkUpdateInventory } from '@/app/actions/inventory';
import ProductDetailModal from '@/components/shared/ProductDetailModal';
import Pagination from '@/components/shared/Pagination';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface InventoryManagerViewProps {
  initialInventory: any[];
  initialHasMore?: boolean;
  initialNextCursor?: string | null;
}

export default function InventoryManagerView({ 
  initialInventory, 
  initialHasMore,
  initialNextCursor,
}: InventoryManagerViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Estados de Filtros
  const [search, setSearch] = useState(searchParams.get('q') || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('cat') || "");
  const [stockFilter, setStockFilter] = useState(searchParams.get('stock') || "all"); // 'all' | 'instock' | 'outstock' | 'lowstock'
  const [channelFilter, setChannelFilter] = useState(searchParams.get('canal') || "all"); // 'all' | 'web' | 'whatsapp' | 'both'
  const [showFilters, setShowFilters] = useState(false);
  const [sortOrder, setSortOrder] = useState(searchParams.get('sort') || "none"); // 'none' | 'name_asc' | 'name_desc' | 'stock_asc' | 'stock_desc' | 'price_asc' | 'price_desc'

  const [inventory, setInventory] = useState(initialInventory);
  
  // A1: Estado para el modal de detalle
  const [selectedDetailItem, setSelectedDetailItem] = useState<any | null>(null);

  // A2: Estado local de modificaciones pendientes de stock
  // Clave: item.id (o inventoryId), Valor: nuevo stockQty
  const [pendingStockChanges, setPendingStockChanges] = useState<Record<string, number>>({});
  const [isSavingStock, setIsSavingStock] = useState(false);
  const [pendingNavigationUrl, setPendingNavigationUrl] = useState<string | null>(null);

  // Paginación client-side
  const [pageStr, setPageStr] = useUrlStateLocal('page', '1');
  const currentPage = Number(pageStr) || 1;
  const ITEMS_PER_PAGE = 12;

  // Helper para escribir parámetros en la URL
  const setUrlParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // Helper local para sincronizar parámetros sin loop infinito de next hooks
  function useUrlStateLocal(key: string, defaultValue: string): [string, (val: string) => void] {
    const val = searchParams.get(key) || defaultValue;
    const setVal = (newVal: string) => {
      setUrlParams({ [key]: newVal === defaultValue ? null : newVal });
    };
    return [val, setVal];
  }

  // Sincronizar input de búsqueda con URL (con debounce de 300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setUrlParams({ q: search || null, page: null }); // Al buscar, volvemos a la pag 1
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Sincronizar selectores de filtros con URL
  useEffect(() => {
    setUrlParams({
      cat: selectedCategory || null,
      stock: stockFilter === 'all' ? null : stockFilter,
      canal: channelFilter === 'all' ? null : channelFilter,
      sort: sortOrder === 'none' ? null : sortOrder
    });
  }, [selectedCategory, stockFilter, channelFilter, sortOrder]);

  // A2: Advertencia de cambios sin guardar al navegar
  useEffect(() => {
    const hasChanges = Object.keys(pendingStockChanges).length > 0;
    if (!hasChanges) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (target && target.href) {
        // Ignorar clicks con modificadores
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        
        e.preventDefault();
        e.stopPropagation();
        setPendingNavigationUrl(target.href);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleAnchorClick, true);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleAnchorClick, true);
    };
  }, [pendingStockChanges]);

  // Detectar y notificar parámetros edit o detail (Fase 8.10)
  useEffect(() => {
    const editId = searchParams.get('edit');
    const detailId = searchParams.get('detail');

    if (detailId) {
      const foundItem = inventory.find(i => i.product.id === detailId || i.id === detailId || i.productId === detailId);
      if (foundItem) {
        setSelectedDetailItem(foundItem);
      } else {
        toast.error("Producto no encontrado en inventario.");
      }

      // Limpiar los parámetros de la URL de manera limpia
      const params = new URLSearchParams(searchParams.toString());
      params.delete('detail');
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }

    if (editId) {
      const foundItem = inventory.find(i => i.product.id === editId || i.id === editId || i.productId === editId);
      if (foundItem) {
        toast.info("Seleccioná el producto en inventario para editarlo");
        setTimeout(() => {
          const element = document.getElementById(`product-card-${foundItem.id}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('border-[#7CB9E8]', 'ring-4', 'ring-[#7CB9E8]/20');
            setTimeout(() => {
              element.classList.remove('border-[#7CB9E8]', 'ring-4', 'ring-[#7CB9E8]/20');
            }, 3000);
          }
        }, 100);
      } else {
        toast.error("Producto no encontrado en inventario.");
      }

      // Limpiar los parámetros de la URL de manera limpia
      const params = new URLSearchParams(searchParams.toString());
      params.delete('edit');
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [searchParams, inventory]);

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/csv/import', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        toast.success('CSV importado con éxito. Recargando...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        toast.error(data.error || 'Error al importar CSV.');
      }
    } catch {
      toast.error('Error de red al importar CSV.');
    }
  };

  // A2: Modificar stockQty localmente
  const handleModifyStock = (itemId: string, increment: boolean, currentQty: number) => {
    const currentPending = pendingStockChanges[itemId] !== undefined ? pendingStockChanges[itemId] : currentQty;
    const newQty = increment ? currentPending + 1 : Math.max(0, currentPending - 1);
    
    setPendingStockChanges(prev => ({
      ...prev,
      [itemId]: newQty
    }));
  };

  // A2: Guardar cambios de stock pendientes
  const handleSaveAllChanges = async () => {
    const updates = Object.entries(pendingStockChanges).map(([id, stockQty]) => {
      const invItem = inventory.find(i => i.id === id);
      return {
        id,
        stockQty,
        version: invItem ? invItem.version : undefined
      };
    });

    if (updates.length === 0) return;

    setIsSavingStock(true);
    try {
      const res = await bulkUpdateInventory(updates);
      if (res.success) {
        toast.success(`Se actualizaron ${updates.length} productos correctamente.`);
        // Actualizar el estado de inventario en memoria
        setInventory(prev => prev.map(item => {
          if (pendingStockChanges[item.id] !== undefined) {
            return {
              ...item,
              stockQty: pendingStockChanges[item.id],
              version: item.version + 1
            };
          }
          return item;
        }));
        setPendingStockChanges({});
      } else {
        if (res.error?.includes('STALE_VERSION') || res.error?.includes('modificó este producto')) {
          toast.error("Lo sentimos, otro usuario modificó este producto. El stock ha sido actualizado.");
          router.refresh();
          setPendingStockChanges({});
        } else {
          toast.error(res.error || "Ocurrió un error al guardar los cambios.");
        }
      }
    } catch {
      toast.error("Error al conectar con el servidor.");
    } finally {
      setIsSavingStock(false);
    }
  };

  // Filtrado reactivo en memoria combinando búsqueda y todos los filtros seleccionados
  const filtered = inventory.filter(item => {
    // Búsqueda por texto (nombre o SKU)
    const matchText = 
      item.product.name.toLowerCase().includes(search.toLowerCase()) ||
      item.product.sku?.toLowerCase().includes(search.toLowerCase());

    // Categoría
    let matchCategory = true;
    if (selectedCategory) {
      const itemCategory = (item.product.category?.name || item.product.category || '').toLowerCase();
      matchCategory = itemCategory.includes(selectedCategory.toLowerCase());
    }

    // Nivel de stock
    let matchStock = true;
    const currentStock = pendingStockChanges[item.id] !== undefined ? pendingStockChanges[item.id] : item.stockQty;
    if (stockFilter === 'instock') {
      matchStock = currentStock > 0;
    } else if (stockFilter === 'outstock') {
      matchStock = currentStock === 0;
    } else if (stockFilter === 'lowstock') {
      matchStock = currentStock > 0 && currentStock < (item.minStock || 10);
    }

    // Canal de venta
    let matchChannel = true;
    const hasWhatsApp = item.channels?.includes('whatsapp') || false;
    const hasWeb = !hasWhatsApp || item.channels?.includes('web');

    if (channelFilter === 'whatsapp') {
      matchChannel = hasWhatsApp;
    } else if (channelFilter === 'web') {
      matchChannel = hasWeb && !hasWhatsApp;
    } else if (channelFilter === 'both') {
      matchChannel = hasWhatsApp && hasWeb;
    }

    return matchText && matchCategory && matchStock && matchChannel;
  });

  // Ordenamiento 9.7.4
  const sorted = [...filtered].sort((a, b) => {
    const stockA = pendingStockChanges[a.id] !== undefined ? pendingStockChanges[a.id] : a.stockQty;
    const stockB = pendingStockChanges[b.id] !== undefined ? pendingStockChanges[b.id] : b.stockQty;

    const priceA = Number(a.wholesalePrice || 0);
    const priceB = Number(b.wholesalePrice || 0);

    if (sortOrder === 'name_asc') {
      return a.product.name.localeCompare(b.product.name);
    } else if (sortOrder === 'name_desc') {
      return b.product.name.localeCompare(a.product.name);
    } else if (sortOrder === 'stock_asc') {
      return stockA - stockB;
    } else if (sortOrder === 'stock_desc') {
      return stockB - stockA;
    } else if (sortOrder === 'price_asc') {
      return priceA - priceB;
    } else if (sortOrder === 'price_desc') {
      return priceB - priceA;
    }
    return 0; // 'none'
  });

  const lowStock = inventory.filter(item => {
    const currentStock = pendingStockChanges[item.id] !== undefined ? pendingStockChanges[item.id] : item.stockQty;
    return currentStock < (item.minStock || 10);
  });

  // Paginación client-side: slice del array ordenado y filtrado
  const totalPages = Math.ceil(sorted.length / ITEMS_PER_PAGE);
  const displayedInventory = sorted.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const hasPendingChanges = Object.keys(pendingStockChanges).length > 0;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in duration-700">
      
      {/* HEADER SECTION */}
      <div className="bg-slate-950 rounded-2xl md:rounded-[3rem] p-5 md:p-10 text-white relative overflow-hidden shadow-2xl">
         <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/10 blur-[80px] rounded-full"></div>
         <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="space-y-4 text-center md:text-left">
               <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] text-[#7CB9E8]">
                  <Package className="w-3 h-3" /> Control de Activos
               </div>
               <h1 className="text-5xl font-black tracking-tighter uppercase italic">Control de <span className="text-[#7CB9E8]">Stock</span></h1>
               <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Monitoreo en Tiempo Real MiLocal.Ar</p>
            </div>

            <div className="flex gap-4">
               <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-3xl text-center min-w-[140px]">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Items</p>
                  <p className="text-3xl font-black">{inventory.length}</p>
               </div>
               <div className={`p-6 rounded-3xl text-center min-w-[140px] border ${lowStock.length > 0 ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-white/5 border-white/10 text-white'}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest mb-1">Alertas</p>
                  <p className="text-3xl font-black">{lowStock.length}</p>
               </div>
            </div>
         </div>
      </div>

      {/* SEARCH AND TOOLS */}
      <div className="flex flex-col md:flex-row gap-4">
         <div className="relative flex-1 group">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#7CB9E8] transition-colors w-4 h-4" />
            <input 
               type="text" 
               placeholder="Buscar por producto o SKU..."
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="w-full bg-white border-2 border-slate-50 focus:border-[#7CB9E8] rounded-2xl py-6 pl-14 pr-8 text-xs font-black uppercase tracking-widest outline-none shadow-sm transition-all"
            />
         </div>
         <div className="flex gap-2">
            <button 
               onClick={() => setShowFilters(!showFilters)}
               className={`p-6 rounded-2xl border-2 transition-all shadow-sm cursor-pointer ${showFilters || sortOrder !== 'none' ? 'bg-[#7CB9E8]/10 border-[#7CB9E8] text-[#7CB9E8]' : 'bg-white border-slate-50 text-slate-400 hover:text-[#7CB9E8]'}`}
               aria-label="Filtrar inventario"
            >
               <Filter className="w-5 h-5" />
            </button>
            <input 
               type="file" 
               ref={fileInputRef} 
               onChange={handleCsvImport} 
               accept=".csv" 
               className="hidden" 
            />
            <button 
               onClick={() => fileInputRef.current?.click()}
               className="bg-slate-950 text-white px-8 py-6 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center gap-3 cursor-pointer"
            >
               <Upload className="w-4 h-4" /> Cargar CSV
            </button>
         </div>
      </div>

      {/* PANEL DE FILTROS Y ORDENAMIENTO DESPLEGABLE */}
      {showFilters && (
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-6 animate-in fade-in slide-in-from-top-4 duration-300">
          {/* Categoría */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Categoría</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] cursor-pointer"
            >
              <option value="">Todas las categorías</option>
              <option value="Bebidas">Bebidas</option>
              <option value="Golosinas">Golosinas y snacks</option>
              <option value="Tabaco">Kiosko y tabaquería</option>
              <option value="Lácteos">Lácteos y quesos</option>
              <option value="Limpieza">Limpieza del hogar</option>
              <option value="Perfumería">Perfumería y cuidado personal</option>
              <option value="Alimentos">Alimentos secos y envasados</option>
              <option value="Otros">Otros</option>
            </select>
          </div>

          {/* Stock */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Nivel de Stock</label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] cursor-pointer"
            >
              <option value="all">Todos</option>
              <option value="instock">Con Stock</option>
              <option value="outstock">Sin Stock</option>
              <option value="lowstock">Bajo Stock (&lt; 10)</option>
            </select>
          </div>

          {/* Canal */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Canal de Venta</label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] cursor-pointer"
            >
              <option value="all">Todos los canales</option>
              <option value="web">Web App</option>
              <option value="whatsapp">WhatsApp Bot</option>
              <option value="both">Ambos</option>
            </select>
          </div>

          {/* Ordenar */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Ordenar por</label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] cursor-pointer"
            >
              <option value="none">Sin orden</option>
              <option value="name_asc">Nombre (A - Z)</option>
              <option value="name_desc">Nombre (Z - A)</option>
              <option value="stock_asc">Menor Stock</option>
              <option value="stock_desc">Mayor Stock</option>
              <option value="price_asc">Menor Precio</option>
              <option value="price_desc">Mayor Precio</option>
            </select>
          </div>
        </div>
      )}

      {/* STOCK GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {displayedInventory.length === 0 ? (
            <div className="col-span-full py-32 text-center bg-white border-2 border-dashed border-slate-100 rounded-[4rem]">
               <p className="text-sm font-black text-slate-300 uppercase tracking-[0.4em]">Sin coincidencias en el inventario</p>
            </div>
         ) : (
            displayedInventory.map((item) => {
              const currentStock = pendingStockChanges[item.id] !== undefined ? pendingStockChanges[item.id] : item.stockQty;
              const hasChange = pendingStockChanges[item.id] !== undefined && pendingStockChanges[item.id] !== item.stockQty;
              const isLow = currentStock < (item.minStock || 10);

              return (
               <div 
                 key={item.id} 
                 id={`product-card-${item.id}`}
                 className={`bg-white rounded-[2.5rem] p-8 border-2 transition-all duration-500 group relative overflow-hidden ${isLow ? 'border-rose-100 shadow-rose-500/5' : hasChange ? 'border-[#7CB9E8] shadow-2xl' : 'border-slate-50 hover:border-[#7CB9E8]/20 hover:shadow-2xl hover:shadow-[#7CB9E8]/10'}`}
               >
                  {isLow && (
                     <div className="absolute top-6 right-6 flex items-center gap-1.5 bg-rose-50 text-rose-600 px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest animate-bounce">
                        <AlertTriangle className="w-3 h-3" /> Stock Bajo
                     </div>
                  )}

                  {hasChange && (
                     <div className="absolute top-6 right-6 bg-[#D6EBF7] text-[#4A90B8] px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest">
                        Modificado
                     </div>
                  )}

                  <header className="mb-6">
                     <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-2xl group-hover:bg-[#F0F7FF] transition-colors">
                        �Y"�
                     </div>
                  </header>

                  <div className="space-y-1 mb-8">
                     <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight truncate" title={item.product.name}>{item.product.name}</h3>
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">SKU: {item.product.sku || 'N/A'}</p>
                  </div>

                  <div className="bg-slate-50 rounded-3xl p-6 flex items-center justify-between mb-8 group-hover:bg-white border border-transparent group-hover:border-slate-100 transition-all">
                     <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">En Depósito</p>
                        <p className={`text-3xl font-black ${isLow ? 'text-rose-600' : 'text-slate-900'}`}>{currentStock}</p>
                     </div>
                     <div className="flex gap-2">
                        <button 
                           onClick={() => handleModifyStock(item.id, false, item.stockQty)}
                           disabled={currentStock <= 0}
                           className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-500 transition-all active:scale-90 cursor-pointer select-none disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                           <Minus className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleModifyStock(item.id, true, item.stockQty)}
                          className="w-10 h-10 bg-slate-950 text-white rounded-xl flex items-center justify-center hover:bg-[#7CB9E8] transition-all active:scale-90 shadow-lg shadow-slate-900/10 cursor-pointer select-none"
                        >
                           <Plus className="w-4 h-4" />
                        </button>
                     </div>
                  </div>

                  <div className="flex items-center justify-between px-2 pt-4 border-t border-slate-50">
                     <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest italic">�slt. Mov: {new Date(item.updatedAt).toLocaleDateString()}</p>
                     <button 
                       onClick={() => setSelectedDetailItem(item)}
                       className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest hover:text-slate-950 transition-colors cursor-pointer"
                     >
                       Ver Detalles
                     </button>
                  </div>
               </div>
              );
            })
         )}
      </div>

      {/* COMPONENTE DE PAGINACI�"N */}
      <Pagination 
        currentPage={currentPage} 
        totalPages={totalPages} 
        onPageChange={(page) => setPageStr(String(page))} 
      />

      {/* PANEL FLOTANTE DE CAMBIOS PENDIENTES (A2) */}
      {hasPendingChanges && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-950 text-white px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-6 border border-white/10 animate-in slide-in-from-bottom duration-300 z-50">
          <div className="text-left">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cambios pendientes</p>
            <p className="text-xs font-bold">{Object.keys(pendingStockChanges).length} productos modificados en stock.</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setPendingStockChanges({})}
              disabled={isSavingStock}
              className="px-4 py-2.5 border border-white/10 hover:bg-white/5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 select-none"
            >
              Descartar
            </button>
            <button 
              onClick={handleSaveAllChanges}
              disabled={isSavingStock}
              className="px-5 py-2.5 bg-[#7CB9E8] hover:bg-white text-[#00275B] hover:shadow-lg rounded-xl text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50 select-none flex items-center gap-2"
            >
              {isSavingStock ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-[#00275B] border-t-transparent animate-spin" />
                  Guardando...
                </>
              ) : "Guardar cambios"}
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE DETALLE DEL PRODUCTO (A1) */}
      <ProductDetailModal 
        isOpen={!!selectedDetailItem} 
        onClose={() => setSelectedDetailItem(null)} 
        item={selectedDetailItem} 
      />

      <ConfirmDialog
        isOpen={!!pendingNavigationUrl}
        title="Cambios sin guardar"
        description="Tienes cambios sin guardar en el stock. ¿Deseas descartarlos para navegar a otra página?"
        confirmText="Sí, descartar"
        cancelText="No, seguir editando"
        variant="danger"
        onConfirm={() => {
          setPendingStockChanges({});
          const dest = pendingNavigationUrl;
          setPendingNavigationUrl(null);
          if (dest) {
            try {
              const url = new URL(dest, window.location.href);
              if (url.origin === window.location.origin) {
                router.push(url.pathname + url.search + url.hash);
              } else {
                window.location.href = dest;
              }
            } catch (err) {
              window.location.href = dest;
            }
          }
        }}
        onCancel={() => setPendingNavigationUrl(null)}
      />

    </div>
  );
}



