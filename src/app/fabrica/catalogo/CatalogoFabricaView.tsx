"use client";

import { useState } from "react";
import ProductoForm from "@/components/shared/ProductoForm";

type ViewMode = "list" | "form";

interface Product {
  id: string;
  name: string;
  brand: string;
  isActive: boolean;
  stockQty: number;
  factoryCostPrice: number | null;
  category: { name: string };
  createdAt: string;
}

interface Props {
  initialProducts: Product[];
  initialHasMore?: boolean;
  initialNextCursor?: string | null;
}

export default function CatalogoFabricaView({ initialProducts, initialHasMore, initialNextCursor }: Props) {
  const [view, setView] = useState<ViewMode>("list");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const handleSuccess = (saved: any) => {
    setProducts(prev =>
      saved.id && prev.find(p => p.id === saved.id)
        ? prev.map(p => p.id === saved.id ? saved : p)
        : [saved, ...prev]
    );
    setView("list");
    setEditingProduct(null);
  };

  return (
    <div className="py-8 space-y-8">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] mb-1">Catálogo Marketplace</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter">
            Catálogo <span className="text-[#7CB9E8] italic">de Productos</span>
          </h1>
          <p className="text-slate-400 text-sm font-bold mt-1">{products.length} producto{products.length !== 1 ? "s" : ""} registrado{products.length !== 1 ? "s" : ""}</p>
        </div>

        <div className="flex gap-3">
          {view === "list" ? (
            <button
              onClick={() => { setEditingProduct(null); setView("form"); }}
              className="bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] px-6 py-3 rounded-xl transition-all shadow-lg shadow-[#7CB9E8]/20 active:scale-95 uppercase tracking-widest border border-transparent hover:border-[#7CB9E8]"
            >
              + Nuevo Producto
            </button>
          ) : (
            <button
              onClick={() => { setView("list"); setEditingProduct(null); }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-500 font-black text-[10px] px-6 py-3 rounded-xl transition-all border border-slate-200 uppercase tracking-widest"
            >
              �?� Volver al Listado
            </button>
          )}
        </div>
      </div>

      {/* CONTENIDO */}
      {view === "form" ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <h2 className="text-lg font-black text-slate-900 mb-6 uppercase tracking-tight">
            {editingProduct ? `Editando: ${editingProduct.name}` : "Nuevo Producto"}
          </h2>

          <ProductoForm
            initial={editingProduct ? {
              id: editingProduct.id,
              name: editingProduct.name,
              brand: editingProduct.brand,
              isActive: editingProduct.isActive,
              stockQty: editingProduct.stockQty,
              factoryCostPrice: editingProduct.factoryCostPrice ?? undefined,
            } : undefined}
            onSuccess={handleSuccess}
            onCancel={() => { setView("list"); setEditingProduct(null); }}
          />
        </div>
      ) : (
        <div className="animate-in fade-in duration-500">
          {products.length === 0 ? (
            <div className="text-center py-24 space-y-6">
              <p className="text-6xl">�Y"�</p>
              <p className="text-slate-300 font-black uppercase tracking-widest text-sm">Sin productos cargados aún</p>

              <button
                onClick={() => setView("form")}
                className="bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] px-8 py-4 rounded-2xl transition-all shadow-xl shadow-[#7CB9E8]/20 uppercase tracking-widest border border-transparent hover:border-[#7CB9E8]"
              >
                Cargar mi primer producto
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/50">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 text-[9px] font-black uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-4">Producto</th>
                    <th className="px-6 py-4">Categoría</th>
                    <th className="px-6 py-4 text-right">Precio</th>
                    <th className="px-6 py-4 text-center">Stock</th>
                    <th className="px-6 py-4 text-center">Estado</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4">
                        <p className="font-black text-slate-900 text-sm">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold">{p.brand}</p>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-[10px] font-black text-[#7CB9E8]/70 uppercase tracking-wider">{p.category?.name}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-black text-slate-900">
                          {p.factoryCostPrice ? `$${Number(p.factoryCostPrice).toLocaleString("es-AR")}` : "---"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.stockQty > 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                          {p.stockQty}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${p.isActive ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-500/20 text-slate-400"}`}>
                          {p.isActive ? "Activo" : "Borrador"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => { setEditingProduct(p); setView("form"); }}
                          className="text-[9px] font-black text-[#7CB9E8] hover:text-[#00275B] uppercase tracking-widest transition-colors"
                        >
                          Editar �?'
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

