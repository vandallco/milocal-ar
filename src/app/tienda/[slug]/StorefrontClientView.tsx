'use client';

import React, { useState, useEffect } from 'react';
import { 
  Store, 
  MapPin, 
  Star, 
  MessageSquare, 
  ShieldCheck, 
  Share2, 
  Filter,
  Plus,
  Package,
  Check
} from 'lucide-react';
import WhatsAppConsultButton from '@/components/shared/WhatsAppConsultButton';
import { useCartStore } from '@/store/useCartStore';
import { toast } from 'sonner';

interface StorefrontClientViewProps {
  vendor: any;
  badges: any[];
}

export default function StorefrontClientView({ vendor, badges }: StorefrontClientViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [addedItemIds, setAddedItemIds] = useState<Record<string, boolean>>({});
  const [isMounted, setIsMounted] = useState(false);

  const addItem = useCartStore(state => state.addItem);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleAddToCart = (item: any) => {
    addItem({
      id: item.productId,
      wholesalerId: vendor.id,
      wholesalerName: vendor.storeName,
      name: item.product.name,
      price: Number(item.wholesalePrice),
      moq: item.product.minOrderQty || 1,
      image: item.product.images?.[0] || undefined,
      tierPrices: item.product.tierPrices?.map((t: any) => ({ minQty: t.minQty, price: Number(t.price) })) || []
    });

    toast.success(`"${item.product.name}" agregado al carrito.`);

    // Feedback visual temporal
    setAddedItemIds(prev => ({ ...prev, [item.productId]: true }));
    setTimeout(() => {
      setAddedItemIds(prev => ({ ...prev, [item.productId]: false }));
    }, 1500);
  };

  // Obtener categor�as din�micas �nicas del inventario
  const categories = Array.from(
    new Set(vendor.inventory.map((i: any) => i.product.category?.name || 'General'))
  ).sort() as string[];

  // Filtrar inventario seg�n la categor�a seleccionada
  const filteredInventory = selectedCategory
    ? vendor.inventory.filter((i: any) => (i.product.category?.name || 'General') === selectedCategory)
    : vendor.inventory;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: vendor.storeName,
          text: `Mir� el cat�logo mayorista de ${vendor.storeName} en MiLocal.Ar`,
          url: window.location.href,
        });
      } catch {
        // Ignorar
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Enlace de la tienda copiado al portapapeles.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Banner & Profile */}
      <div className="bg-white border-b border-slate-200">
        <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
          <div className="absolute inset-0 bg-black/10" />
        </div>
        <div className="container mx-auto px-4 -mt-12 pb-8 relative z-10">
          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="w-32 h-32 rounded-3xl bg-white p-2 shadow-xl border border-slate-100 flex-shrink-0">
              <div className="w-full h-full rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 text-4xl font-bold">
                {vendor.storeName?.[0]}
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-black text-slate-900">{vendor.storeName}</h1>
                {vendor.role === 'FABRICA' && (
                  <div className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold border border-blue-100">
                    <ShieldCheck size={14} />
                    F�brica Oficial
                  </div>
                )}
                {badges.map(badge => (
                   <div key={badge.id} className={`flex items-center gap-1 px-3 py-1 ${badge.color} text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm`}>
                      <span>{badge.icon}</span>
                      {badge.label}
                   </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-1">
                  <MapPin size={16} />
                  {vendor.city}, {vendor.province?.name}
                </div>
                <div className="flex items-center gap-1 font-bold text-amber-500">
                  <Star size={16} fill="currentColor" />
                  {vendor.avgRating > 0 ? vendor.avgRating.toFixed(1) : 'Nuevo'}
                  <span className="font-normal text-slate-400 ml-1">({vendor.avgRatingCount || 0} reviews)</span>
                </div>
                <div className="flex items-center gap-1 font-black text-slate-900 uppercase text-[10px] tracking-widest">
                  <span className="bg-slate-100 px-2 py-0.5 rounded mr-1">{vendor.totalSales}</span>
                  ventas concretadas
                </div>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <WhatsAppConsultButton 
                wholesalerNumber={vendor.whatsappNumber || ''} 
                productName={`tu tienda "${vendor.storeName}"`} 
              />
              <button 
                onClick={handleShare}
                className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                title="Compartir tienda"
              >
                <Share2 size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 mt-8 pb-20">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Filters Sidebar */}
          <aside className="w-full md:w-64 space-y-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Filter size={18} />
                Categor�as
              </h3>
              <div className="space-y-2">
                <button 
                  onClick={() => setSelectedCategory(null)}
                  className={`w-full text-left p-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                    selectedCategory === null 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Todos los productos
                </button>
                {categories.map(cat => (
                  <button 
                    key={cat} 
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left p-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                      selectedCategory === cat 
                        ? 'bg-blue-50 text-blue-600 font-bold' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="bg-blue-600 p-6 rounded-2xl text-white shadow-xl shadow-blue-200 relative overflow-hidden">
              <div className="relative z-10">
                <h4 className="font-bold mb-2">Compr� Directo</h4>
                <p className="text-xs text-blue-100 leading-relaxed">
                  Ahorr� costos de intermediarios comprando directamente a trav�s de nuestra plataforma con 0.5% de comisín.
                </p>
              </div>
              <Store className="absolute -right-4 -bottom-4 w-24 h-24 text-blue-500/30 rotate-12" />
            </div>
          </aside>

          {/* Product Grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Cat�logo de Productos</h2>
              <div className="text-sm text-slate-500 font-medium">
                Mostrando {filteredInventory.length} productos
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInventory.map((item: any) => {
                const isOutOfStock = item.stockQty <= 0;
                const isAdded = !!addedItemIds[item.productId];

                return (
                  <div key={item.productId} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group flex flex-col justify-between">
                    <div>
                      <div className="aspect-square bg-slate-50 relative flex items-center justify-center text-slate-300">
                         {item.product.images?.[0] ? (
                           <img 
                             src={item.product.images[0]} 
                             alt={item.product.name} 
                             className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                           />
                         ) : (
                           <Package size={48} strokeWidth={1} />
                         )}
                         {isOutOfStock && (
                           <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center">
                             <span className="bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full shadow-md">
                               Agotado
                             </span>
                           </div>
                         )}
                      </div>
                      <div className="p-4">
                        <div className="text-[10px] font-bold text-blue-600 uppercase mb-1">
                          {item.product.category?.name || 'General'}
                        </div>
                        <h3 className="font-bold text-slate-900 line-clamp-2 mb-1 group-hover:text-blue-600 transition-colors h-10 leading-snug">
                          {item.product.name}
                        </h3>
                        <div className="text-xs text-slate-400 mb-4">
                          SKU: {item.product.sku || 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div className="p-4 pt-0">
                      <div className="flex items-center justify-between">
                        <div className="text-xl font-black text-slate-900">
                          ${Number(item.wholesalePrice).toLocaleString('es-AR')}
                        </div>
                        {isMounted && (
                          <button 
                            disabled={isOutOfStock}
                            onClick={() => handleAddToCart(item)}
                            className={`p-2 rounded-lg transition-all cursor-pointer select-none border ${
                              isOutOfStock
                                ? 'bg-slate-100 text-slate-400 border-transparent cursor-not-allowed'
                                : isAdded
                                ? 'bg-emerald-500 text-white border-emerald-500'
                                : 'bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white border-transparent active:scale-95'
                            }`}
                            title={isOutOfStock ? "Producto sin stock" : "Agregar al pedido"}
                          >
                            {isAdded ? <Check size={20} /> : <Plus size={20} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredInventory.length === 0 && (
              <div className="py-20 text-center bg-white border border-slate-100 rounded-2xl flex flex-col items-center justify-center gap-3">
                <Package className="w-12 h-12 text-slate-300" />
                <p className="font-bold text-slate-500">No encontramos productos en esta categor�a.</p>
                <p className="text-xs text-slate-400">El mayorista án no ha cargado ofertas bajo este rubro.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <WhatsAppConsultButton 
        wholesalerNumber={vendor.whatsappNumber || ''} 
        productName="tus productos" 
        variant="floating"
      />
    </div>
  );
}
