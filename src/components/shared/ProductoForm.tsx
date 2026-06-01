"use client";

import { useState, useEffect, useCallback } from "react";
import { saveProduct, getCategories, type ProductFormData } from "@/app/actions/productos";

interface ProductFormProps {
  initial?: Partial<ProductFormData>;
  onSuccess?: (product: any) => void;
  onCancel?: () => void;
}

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// Sub-componente: Card de vista previa
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
function ProductPreviewCard({ data }: { data: Partial<ProductFormData> }) {
  return (
    <div className="bg-gradient-to-br from-slate-900 to-[#001D44] rounded-[2rem] p-6 border border-white/10 sticky top-6">
      <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] mb-5 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#7CB9E8] animate-pulse" />
        Vista Previa del Comprador
      </p>

      {/* Imagen principal */}
      <div className="w-full aspect-square rounded-[1.5rem] overflow-hidden bg-white/5 border border-white/10 mb-5 flex items-center justify-center">
        {data.images?.[0] ? (
          <img src={data.images[0]} alt="preview" className="w-full h-full object-cover" />
        ) : (
          <span className="text-5xl opacity-20">�Y"�</span>
        )}
      </div>

      {/* Datos */}
      <div className="space-y-3">
        <div>
          <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">{data.brand || "Marca"}</p>
          <p className="font-black text-white text-base leading-tight mt-0.5">{data.name || "Nombre del producto"}</p>
        </div>

        <p className="text-[10px] text-white/50 line-clamp-3 leading-relaxed">
          {data.description || "La descripción del producto aparecerá aquí..."}
        </p>

        <div className="flex items-end justify-between pt-2 border-t border-white/10">
          <div>
            <p className="text-[9px] text-white/30 font-black uppercase">Precio unitario</p>
            <p className="text-2xl font-black text-[#7CB9E8]">
              {data.factoryCostPrice ? `$${Number(data.factoryCostPrice).toLocaleString("es-AR")}` : "$0"}
            </p>
            {data.bulkPrice && data.bulkQuantity && (
              <p className="text-[9px] text-emerald-400 font-black mt-1">
                Bulto x{data.bulkQuantity}: ${Number(data.bulkPrice).toLocaleString("es-AR")}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${(data.stockQty ?? 0) > 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
              {(data.stockQty ?? 0) > 0 ? `${data.stockQty} en stock` : "Sin stock"}
            </p>
            <p className="text-[9px] text-white/30 font-black mt-1">Entrega: {data.deliveryDays || 3} días</p>
          </div>
        </div>

        {data.minOrderQty && data.minOrderQty > 1 && (
          <p className="text-[9px] text-amber-400/70 font-black uppercase tracking-wider">
            Pedido mínimo: {data.minOrderQty} unidades
          </p>
        )}

        {!data.isActive && (
          <div className="bg-slate-500/20 border border-slate-500/30 rounded-xl p-2 text-center">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">BORRADOR �?" No visible</p>
          </div>
        )}
      </div>
    </div>
  );
}

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// Componente principal
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
export default function ProductoForm({ initial, onSuccess, onCancel }: ProductFormProps) {
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [form, setForm] = useState<ProductFormData>({
    name: "",
    brand: "",
    description: "",
    categoryId: "",
    sku: "",
    factoryCostPrice: undefined,
    suggestedRetailPrice: undefined,
    bulkPrice: undefined,
    bulkQuantity: undefined,
    stockQty: 0,
    lowStockAlert: undefined,
    minOrderQty: 1,
    maxOrderQty: undefined,
    deliveryDays: 3,
    isActive: true,
    images: [],
    ...initial,
  });

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const set = (key: keyof ProductFormData, value: any) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const handleImageUrl = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no puede superar 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      set("images", [reader.result as string, ...(form.images?.slice(1) ?? [])]);
    };
    reader.readAsDataURL(file);
  }, [form.images]);

  const handleSubmit = async (e: React.FormEvent, draft = false) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setIsSaving(true);
    const payload: ProductFormData = { ...form, isActive: draft ? false : form.isActive };
    const res = await saveProduct(payload);
    setIsSaving(false);
    if (res.success) {
      setSuccessMsg(draft ? "Borrador guardado." : "¡Producto publicado con éxito!");
      onSuccess?.(res.data);
    } else {
      setError(res.error ?? "Error desconocido.");
    }
  };

  const inputClass = "w-full bg-slate-900 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-white/20 transition-all";
  const labelClass = "block text-[9px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] mb-2 ml-1";

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8">
      {/* �"?�"? FORMULARIO �"?�"? */}
      <form onSubmit={handleSubmit} className="space-y-8">

        {/* Mensajes */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-2xl p-4 text-[11px] font-black uppercase tracking-wider text-center">
            �s� {error}
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-2xl p-4 text-[11px] font-black uppercase tracking-wider text-center">
            ño" {successMsg}
          </div>
        )}

        {/* �"?�"? SECCI�"N 1: Info básica �"?�"? */}
        <section className="bg-slate-900/60 border border-white/5 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] flex items-center gap-3">
            <span className="w-2 h-2 bg-[#7CB9E8] rounded-full animate-pulse shadow-[0_0_8px_#7CB9E8]" />
            Información Básica
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Nombre del Producto *</label>
              <input value={form.name} onChange={e => set("name", e.target.value)}
                placeholder="Ej: Coca Cola 2.25L" required className={inputClass} maxLength={120} />
              <p className="text-[9px] text-white/20 ml-1 mt-1">{form.name.length}/120</p>
            </div>
            <div>
              <label className={labelClass}>Marca</label>
              <input value={form.brand} onChange={e => set("brand", e.target.value)}
                placeholder="Ej: Coca Cola" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Categoría *</label>
              <select value={form.categoryId} onChange={e => set("categoryId", e.target.value)}
                required className={`${inputClass} appearance-none cursor-pointer`}>
                <option value="" className="bg-slate-900">Seleccionar categoría...</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>SKU / Código interno</label>
              <input value={form.sku} onChange={e => set("sku", e.target.value)}
                placeholder="Se genera automáticamente si está vacío" className={inputClass} />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className={labelClass}>
                Descripción *{" "}
                <span className="text-white/20 normal-case font-bold">({form.description?.length || 0}/500 caracteres)</span>
              </label>
              <button
                type="button"
                disabled={isGeneratingDesc || !form.name}
                onClick={async () => {
                  setIsGeneratingDesc(true);
                  const catName = categories.find(c => c.id === form.categoryId)?.name ?? "";
                  try {
                    const res = await fetch("/api/productos/generate-description", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        name: form.name,
                        brand: form.brand,
                        category: catName,
                        price: form.factoryCostPrice,
                      }),
                    });
                    const data = await res.json();
                    if (data.success) {
                      set("description", data.description);
                      setSuccessMsg(`Descripción generada con IA. Te quedan ${data.remaining} generaciones en esta hora.`);
                    } else {
                      setError(data.error ?? "No se pudo generar la descripción.");
                    }
                  } catch (err) {
                    setError("Error de conexión con el generador de IA.");
                  } finally {
                    setIsGeneratingDesc(false);
                  }
                }}
                title={!form.name ? "Completá el nombre del producto primero" : "Generar descripción con IA"}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${
                  isGeneratingDesc
                    ? "border-purple-500/30 bg-purple-500/10 text-purple-400 animate-pulse"
                    : "border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 hover:border-purple-400 disabled:opacity-30 disabled:cursor-not-allowed"
                }`}
              >
                {isGeneratingDesc ? "ñ Generando..." : "ñ Generar con IA"}
              </button>
            </div>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              required minLength={10} maxLength={500} rows={4}
              placeholder="Describí el producto: características, beneficios para el negocio comprador, sugerencias de uso..."
              className={`${inputClass} resize-none`} />
          </div>
        </section>

        {/* �"?�"? SECCI�"N 2: Precios y Stock �"?�"? */}
        <section className="bg-slate-900/60 border border-white/5 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            Precios y Stock
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className={labelClass}>Precio Unitario ($) *</label>
              <input type="number" min={0} step={0.01}
                value={form.factoryCostPrice ?? ""} onChange={e => set("factoryCostPrice", Number(e.target.value) || undefined)}
                placeholder="0.00" required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Precio Sugerido Consumidor</label>
              <input type="number" min={0} step={0.01}
                value={form.suggestedRetailPrice ?? ""} onChange={e => set("suggestedRetailPrice", Number(e.target.value) || undefined)}
                placeholder="0.00" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Stock Disponible *</label>
              <input type="number" min={0}
                value={form.stockQty} onChange={e => set("stockQty", Number(e.target.value))}
                required className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Precio por Bulto/Caja ($)</label>
              <input type="number" min={0} step={0.01}
                value={form.bulkPrice ?? ""} onChange={e => set("bulkPrice", Number(e.target.value) || undefined)}
                placeholder="Precio especial si compra el bulto completo" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Unidades por Bulto</label>
              <input type="number" min={1}
                value={form.bulkQuantity ?? ""} onChange={e => set("bulkQuantity", Number(e.target.value) || undefined)}
                placeholder="Ej: 12 unidades por caja" disabled={!form.bulkPrice} className={`${inputClass} disabled:opacity-30`} />
            </div>
          </div>

          <div>
            <label className={labelClass}>Alerta de Stock Bajo (Opcional)</label>
            <input type="number" min={0}
              value={form.lowStockAlert ?? ""} onChange={e => set("lowStockAlert", Number(e.target.value) || undefined)}
              placeholder="Alertarme cuando queden X unidades" className={inputClass} />
          </div>
        </section>

        {/* �"?�"? SECCI�"N 3: Condiciones de Venta �"?�"? */}
        <section className="bg-slate-900/60 border border-white/5 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
            Condiciones de Venta
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className={labelClass}>Pedido Mínimo (unidades) *</label>
              <input type="number" min={1}
                value={form.minOrderQty} onChange={e => set("minOrderQty", Number(e.target.value))}
                required className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Pedido Máximo (opcional)</label>
              <input type="number" min={1}
                value={form.maxOrderQty ?? ""} onChange={e => set("maxOrderQty", Number(e.target.value) || undefined)}
                placeholder="Sin límite" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Días de Entrega Estimados</label>
              <input type="number" min={1} max={30}
                value={form.deliveryDays} onChange={e => set("deliveryDays", Number(e.target.value))}
                className={inputClass} />
            </div>
          </div>

          {/* Roles permitidos */}
          <div>
            <label className={labelClass}>Vendible a</label>
            <div className="flex gap-4 mt-1">
              {[
                { role: "MINORISTA", label: "Minoristas", emoji: "🛍️" },
                { role: "MAYORISTA", label: "Mayoristas", emoji: "🏪" },
              ].map(opt => {
                const checked = form.allowedRoles?.includes(opt.role) ?? true;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => {
                      const current = form.allowedRoles ?? ["MINORISTA", "MAYORISTA"];
                      const next = checked ? current.filter(r => r !== opt.role) : [...current, opt.role];
                      set("allowedRoles", next);
                    }}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                      checked ? "border-[#7CB9E8] bg-[#7CB9E8]/10 text-[#7CB9E8]" : "border-white/10 bg-white/5 text-white/30"
                    }`}
                  >
                    {opt.emoji} {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* �"?�"? SECCI�"N 4: Imagen �"?�"? */}
        <section className="bg-slate-900/60 border border-white/5 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
            Imagen del Producto
          </h3>

          <div className="flex flex-wrap gap-4 items-center">
            {form.images?.map((img, i) => (
              <div key={i} className="relative w-24 h-24 rounded-2xl overflow-hidden border border-white/10">
                <img src={img} alt={`img-${i}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => set("images", form.images?.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 w-5 h-5 bg-rose-500 rounded-full text-white text-[9px] flex items-center justify-center font-black hover:bg-rose-400 transition-colors"
                >ño.</button>
              </div>
            ))}
            {(form.images?.length ?? 0) < 5 && (
              <label className="w-24 h-24 rounded-2xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[#7CB9E8] hover:bg-[#7CB9E8]/5 transition-all group">
                <span className="text-2xl opacity-30 group-hover:opacity-60 transition-opacity">+</span>
                <span className="text-[8px] font-black text-white/30 uppercase tracking-widest">Agregar</span>
                <input type="file" accept="image/*" onChange={handleImageUrl} className="hidden" />
              </label>
            )}
          </div>
          <p className="text-[9px] text-white/25 font-black uppercase tracking-wider">Máx. 5 imágenes · JPG, PNG, WebP · 5 MB c/u</p>
        </section>

        {/* �"?�"? BOTONES �"?�"? */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={isSaving}
            className="flex-1 bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] py-5 rounded-2xl transition-all shadow-xl shadow-[#7CB9E8]/20 active:scale-95 disabled:opacity-50 uppercase tracking-[0.3em]"
          >
            {isSaving ? "Guardando..." : (form.id ? "[ ACTUALIZAR PRODUCTO ]" : "[ PUBLICAR PRODUCTO ]")}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={e => handleSubmit(e as any, true)}
            className="px-8 bg-white/5 hover:bg-white/10 text-white/50 font-black text-[10px] py-5 rounded-2xl transition-all uppercase tracking-[0.2em] border border-white/10 disabled:opacity-30"
          >
            Guardar Borrador
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-6 text-white/30 font-black text-[10px] uppercase tracking-widest hover:text-white/60 transition-colors">
              Cancelar
            </button>
          )}
        </div>
      </form>

      {/* �"?�"? VISTA PREVIA �"?�"? */}
      <div className="hidden xl:block">
        <ProductPreviewCard data={form} />
      </div>
    </div>
  );
}

