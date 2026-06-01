'use client';

import React, { useState } from 'react';
import { 
  Sparkles, 
  Save, 
  Image as ImageIcon, 
  DollarSign, 
  Truck, 
  Clock, 
  CreditCard,
  CheckCircle,
  AlertCircle,
  Eye,
  Star,
  Link2,
  Palette,
  Share2,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import { updatePageAppearance, toggleFeaturedOffer, updatePageSlugAndAppearance } from '@/app/actions/tienda';
import { getOptimizedImageUrl, IMAGE_SIZES } from '@/lib/image-utils';
import { useBackNavigation } from '@/hooks/use-back-navigation';

interface EditarTiendaViewProps {
  page: {
    id: number;
    userId: string;
    slug: string;
    descripcion: string | null;
    logoUrl: string | null;
    coverUrl: string | null;
    pedidoMinimo: number | null;
    costoEnvio: number | null;
    envioGratisDesde: number | null;
    tiempoEntrega: string | null;
    mediosPago: string[];
    colores?: { primario?: string; secundario?: string } | null;
    redesSociales?: { instagram?: string; facebook?: string; tiktok?: string; website?: string } | null;
    slugChangesThisMonth?: number;
    user: {
      storeName: string;
      whatsappNumber: string;
      city: string;
      address: string;
    };
  };
  offers: Array<{
    id: string;
    wholesalePrice: number;
    stockQty: number;
    isFeatured: boolean;
    product: {
      id: string;
      name: string;
      imageUrl: string | null;
      category: string;
      packSize: number;
      unitType: string;
    };
  }>;
  creditsBalance: number;
}

const MEDIOS_PAGO_OPCIONES = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia Bancaria' },
  { id: 'mercadopago', label: 'Mercado Pago' },
  { id: 'credito', label: 'Tarjetas de Crédito / Débito' },
  { id: 'cheque', label: 'Cheques' }
];

export default function EditarTiendaView({
  page,
  offers: initialOffers,
  creditsBalance: initialCreditsBalance
}: EditarTiendaViewProps) {
  const { goBack } = useBackNavigation('/mayorista/tienda');
  // Datos de Formulario
  const [descripcion, setDescripcion] = useState(page.descripcion || '');
  const [pedidoMinimo, setPedidoMinimo] = useState(page.pedidoMinimo?.toString() || '');
  const [costoEnvio, setCostoEnvio] = useState(page.costoEnvio?.toString() || '');
  const [envioGratisDesde, setEnvioGratisDesde] = useState(page.envioGratisDesde?.toString() || '');
  const [tiempoEntrega, setTiempoEntrega] = useState(page.tiempoEntrega || '');
  const [mediosPago, setMediosPago] = useState<string[]>(page.mediosPago || []);

  // Archivos de imagen
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(page.logoUrl);
  const [coverPreview, setCoverPreview] = useState<string | null>(page.coverUrl);

  // Estado slug
  const [slugValue, setSlugValue] = useState(page.slug || '');
  const [slugEditing, setSlugEditing] = useState(false);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const slugChangesLeft = 2 - (page.slugChangesThisMonth ?? 0);

  // Estado colores
  const COLOR_PRESETS_PRIMARY   = ['#00275B','#1E3A5F','#1A1A2E','#2D3436','#6C3483','#1A5276','#0B3954','#1B4F72','#212F3C','#17202A'];
  const COLOR_PRESETS_SECONDARY = ['#FF5C39','#E74C3C','#F39C12','#27AE60','#2980B9','#8E44AD','#16A085','#D35400','#C0392B','#F1C40F'];
  const [colorPrimary,   setColorPrimary]   = useState<string>(((page.colores as any)?.primario   ?? '#00275B'));
  const [colorSecondary, setColorSecondary] = useState<string>(((page.colores as any)?.secundario ?? '#FF5C39'));

  // Estado redes sociales
  const rs = (page.redesSociales ?? {}) as any;
  const [rsInstagram, setRsInstagram] = useState<string>(rs.instagram ?? '');
  const [rsFacebook,  setRsFacebook]  = useState<string>(rs.facebook  ?? '');
  const [rsTiktok,    setRsTiktok]    = useState<string>(rs.tiktok    ?? '');
  const [rsWebsite,   setRsWebsite]   = useState<string>(rs.website   ?? '');

  // Estado guardar apariencia (slug + colores + redes)
  const [isSavingAppearance, setIsSavingAppearance] = useState(false);
  const [appearanceMsg, setAppearanceMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Debounce de verificación de slug
  const slugTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSlugChange = (val: string) => {
    setSlugValue(val);
    setSlugStatus('idle');
    if (slugTimeoutRef.current) clearTimeout(slugTimeoutRef.current);
    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(val) && val !== '') {
      setSlugStatus('invalid');
      return;
    }
    slugTimeoutRef.current = setTimeout(async () => {
      if (!val || val === page.slug) { setSlugStatus('idle'); return; }
      setSlugStatus('checking');
      try {
        const res = await fetch(`/api/tienda/check-slug?slug=${encodeURIComponent(val)}`);
        const data = await res.json();
        setSlugStatus(data.available ? 'available' : 'taken');
      } catch { setSlugStatus('idle'); }
    }, 500);
  };

  const handleSaveAppearance = async () => {
    setIsSavingAppearance(true);
    setAppearanceMsg(null);
    try {
      const res = await updatePageSlugAndAppearance({
        slug: slugValue !== page.slug ? slugValue : undefined,
        colores: { primario: colorPrimary, secundario: colorSecondary },
        redesSociales: { instagram: rsInstagram, facebook: rsFacebook, tiktok: rsTiktok, website: rsWebsite },
      });
      if (res.success) {
        setAppearanceMsg({ type: 'success', text: '¡Apariencia, slug y redes actualizados correctamente!' });
      } else {
        setAppearanceMsg({ type: 'error', text: (res as any).error || 'Error al guardar.' });
      }
    } catch (err: any) {
      setAppearanceMsg({ type: 'error', text: 'Error de conexión.' });
    } finally {
      setIsSavingAppearance(false);
    }
  };

  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Ofertas & Créditos
  const [offers, setOffers] = useState(initialOffers);
  const [creditsBalance, setCreditsBalance] = useState(initialCreditsBalance);
  const [featuredLoading, setFeaturedLoading] = useState<string | null>(null);

  const handleMedioPagoChange = (id: string) => {
    if (mediosPago.includes(id)) {
      setMediosPago(mediosPago.filter(m => m !== id));
    } else {
      setMediosPago([...mediosPago, id]);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    const formData = new FormData();
    formData.append('descripcion', descripcion);
    formData.append('pedidoMinimo', pedidoMinimo);
    formData.append('costoEnvio', costoEnvio);
    formData.append('envioGratisDesde', envioGratisDesde);
    formData.append('tiempoEntrega', tiempoEntrega);
    formData.append('mediosPago', JSON.stringify(mediosPago));

    if (logoFile) {
      formData.append('logoFile', logoFile);
    }
    if (coverFile) {
      formData.append('coverFile', coverFile);
    }

    try {
      const res = await updatePageAppearance(formData);
      if (res.success) {
        setMessage({ type: 'success', text: '¡Apariencia e información de la tienda guardadas correctamente!' });
      } else {
        setMessage({ type: 'error', text: res.error || 'Ocurrió un error al guardar los cambios.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Error de red al intentar conectarse al servidor.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFeatured = async (offerId: string) => {
    setFeaturedLoading(offerId);
    try {
      const res = await toggleFeaturedOffer(offerId);
      if (res.success) {
        if (res.queued) {
          alert(res.message || "Se alcanzó el tope diario. La solicitud ha sido encolada.");
        } else {
          // Actualizar estado local
          setOffers(offers.map(o => {
            if (o.id === offerId) {
              return { ...o, isFeatured: res.isFeatured ?? false };
            }
            return o;
          }));

          // Restar créditos si se destacó
          if (res.isFeatured) {
            setCreditsBalance(prev => Math.max(0, prev - 5));
            alert("¡Producto destacado con éxito! Se consumieron 5 créditos.");
          } else {
            alert("El producto fue quitado de destacados.");
          }
        }
      } else {
        alert(res.error || "No se pudo modificar el estado de destacado de la oferta.");
      }
    } catch (err) {
      alert("Error al intentar comunicarse con el servidor.");
    } finally {
      setFeaturedLoading(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 font-sans bg-slate-50 min-h-screen">
      
      {/* Botón Volver */}
      <button 
        onClick={goBack} 
        className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver
      </button>

      {/* Header Admin */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800">Mi Página Comercial</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Administrá la apariencia pública y las ofertas destacadas de <span className="text-indigo-600 font-bold">{page.user.storeName}</span>
          </p>
        </div>
        
        {/* Panel de Créditos */}
        <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center gap-4 shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
            $
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Créditos Disponibles</span>
            <span className="text-xl font-black text-white">{creditsBalance} CR</span>
          </div>
          <a
            href="/mayorista/creditos"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-3 py-2 rounded-xl transition-all ml-2"
          >
            Cargar
          </a>
        </div>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-xl border flex items-start gap-3 ${
          message.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
            : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
          <span className="text-sm font-semibold">{message.text}</span>
        </div>
      )}

      {/* Grid de Configuración */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Columna Formulario Apariencia (2 Cols) */}
        <form onSubmit={handleFormSubmit} className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-slate-400" />
              Apariencia Comercial
            </h2>

            {/* Selector de Portada */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Imagen de Portada (Banner)</label>
              <div className="relative h-40 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 border-dashed flex items-center justify-center group">
                {coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img 
                    src={getOptimizedImageUrl(coverPreview, IMAGE_SIZES.tiendaCover)} 
                    alt="Vista previa de portada" 
                    className="w-full h-full object-cover" 
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="text-center p-4">
                    <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                    <span className="text-xs text-slate-400 font-semibold block mt-2">No se ha subido portada</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <label className="bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs py-2.5 px-4 min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer shadow-md transition-all active:scale-95">
                    Subir Portada
                    <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
                  </label>
                </div>
              </div>
            </div>

            {/* Selector de Logo */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Logotipo Comercial</label>
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center flex-shrink-0 relative group">
                  {logoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={getOptimizedImageUrl(logoPreview, IMAGE_SIZES.avatar)} 
                      alt="Logo previo" 
                      className="w-full h-full object-cover" 
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="text-xs text-slate-300 font-bold uppercase">Logo</span>
                  )}
                </div>
                <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all active:scale-95">
                  Cambiar Logotipo
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                </label>
              </div>
            </div>

            {/* Descripción comercial */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Descripción de tu Empresa</label>
              <textarea
                rows={3}
                placeholder="Contanos sobre tu local, zonas de cobertura y atención..."
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none placeholder-slate-400 text-slate-700 font-semibold"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <Truck className="w-5 h-5 text-slate-400" />
              Información de Logística y Pedidos
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Pedido Mínimo */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                  Pedido Mínimo ($)
                </label>
                <input
                  type="number"
                  placeholder="Ej. 15000"
                  value={pedidoMinimo}
                  onChange={(e) => setPedidoMinimo(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700 font-bold"
                />
              </div>

              {/* Costo de Envío */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-slate-400" />
                  Costo de Envío ($)
                </label>
                <input
                  type="number"
                  placeholder="Ej. 1200 (0 = Gratis)"
                  value={costoEnvio}
                  onChange={(e) => setCostoEnvio(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700 font-bold"
                />
              </div>

              {/* Envío Gratis Desde */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Envío Gratis Desde ($)
                </label>
                <input
                  type="number"
                  placeholder="Ej. 50000"
                  value={envioGratisDesde}
                  onChange={(e) => setEnvioGratisDesde(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700 font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Tiempo de Entrega */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Tiempo de Entrega
                </label>
                <input
                  type="text"
                  placeholder="Ej. 24-48 hs, 3-5 días..."
                  value={tiempoEntrega}
                  onChange={(e) => setTiempoEntrega(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700 font-semibold"
                />
              </div>

              {/* Medios de Pago */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                  Medios de Pago Aceptados
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MEDIOS_PAGO_OPCIONES.map(option => (
                    <label 
                      key={option.id}
                      className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 cursor-pointer transition-colors min-h-[44px]"
                    >
                      <input
                        type="checkbox"
                        checked={mediosPago.includes(option.id)}
                        onChange={() => handleMedioPagoChange(option.id)}
                        className="w-6 h-6 rounded text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-100 transition-all active:scale-95"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Guardando Cambios...' : 'Guardar Información de Tienda'}
              </button>
            </div>
          </div>
        </form>

        {/* ======== SECCIONES ADICIONALES: Slug, Colores, Redes ======== */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* Feedback de apariencia */}
          {appearanceMsg && (
            <div className={`p-4 rounded-xl border flex items-start gap-3 ${
              appearanceMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>
              {appearanceMsg.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              <span className="text-sm font-semibold">{appearanceMsg.text}</span>
            </div>
          )}

          {/* === SLUG === */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-4">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <Link2 className="w-5 h-5 text-slate-400" /> URL de tu Tienda
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              milocal.ar/tienda/<strong>{slugValue || page.slug}</strong> �?" Quedan <strong>{slugChangesLeft}</strong> cambio{slugChangesLeft !== 1 ? 's' : ''} este mes.
            </p>
            <div className="flex items-center gap-3">
              <div className="flex-1 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">/tienda/</span>
                <input
                  type="text"
                  value={slugValue}
                  onChange={(e) => handleSlugChange(e.target.value.toLowerCase())}
                  disabled={!slugEditing || slugChangesLeft <= 0}
                  className={`w-full pl-16 pr-10 py-2.5 text-sm font-bold rounded-xl border focus:outline-none ${
                    slugEditing ? 'bg-white border-[#7BB3D9] focus:ring-2 focus:ring-[#7BB3D9]/20' : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                />
                {slugStatus === 'checking' && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />}
                {slugStatus === 'available' && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />}
                {(slugStatus === 'taken' || slugStatus === 'invalid') && <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-500" />}
              </div>
              {!slugEditing ? (
                <button
                  type="button"
                  onClick={() => setSlugEditing(true)}
                  disabled={slugChangesLeft <= 0}
                  className="text-xs font-black text-[#4A90B8] uppercase tracking-wider px-4 py-2.5 rounded-xl border border-[#7BB3D9] hover:bg-[#D6EBF7] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Editar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSlugEditing(false)}
                  className="text-xs font-black text-slate-500 uppercase tracking-wider px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all"
                >
                  Cancelar
                </button>
              )}
            </div>
            {slugStatus === 'taken' && <p className="text-xs text-rose-500 font-bold">Ese slug ya está en uso. Probá con otro.</p>}
            {slugStatus === 'invalid' && <p className="text-xs text-rose-500 font-bold">Solo se permiten minúsculas, números y guiones.</p>}
          </div>

          {/* === COLORES === */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-5">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <Palette className="w-5 h-5 text-slate-400" /> Colores de tu Tienda
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Color Primario</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS_PRIMARY.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColorPrimary(c)}
                      style={{ backgroundColor: c }}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        colorPrimary === c ? 'border-slate-900 scale-110 shadow-md' : 'border-transparent hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <div className="w-8 h-8 rounded-lg border border-slate-200" style={{ backgroundColor: colorPrimary }} />
                  <input
                    type="color"
                    value={colorPrimary}
                    onChange={e => setColorPrimary(e.target.value)}
                    className="w-8 h-8 cursor-pointer rounded border-0"
                  />
                  <span className="text-xs font-bold text-slate-400 uppercase">{colorPrimary}</span>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Color Secundario (Acento)</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS_SECONDARY.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColorSecondary(c)}
                      style={{ backgroundColor: c }}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        colorSecondary === c ? 'border-slate-900 scale-110 shadow-md' : 'border-transparent hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <div className="w-8 h-8 rounded-lg border border-slate-200" style={{ backgroundColor: colorSecondary }} />
                  <input
                    type="color"
                    value={colorSecondary}
                    onChange={e => setColorSecondary(e.target.value)}
                    className="w-8 h-8 cursor-pointer rounded border-0"
                  />
                  <span className="text-xs font-bold text-slate-400 uppercase">{colorSecondary}</span>
                </div>
              </div>
            </div>
          </div>

          {/* === REDES SOCIALES === */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-4">
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <Share2 className="w-5 h-5 text-slate-400" /> Redes Sociales
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">�Y"� Instagram</label>
                <input type="text" placeholder="@tu_local" value={rsInstagram}
                  onChange={e => setRsInstagram(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">�Y'� Facebook</label>
                <input type="text" placeholder="tu.local.facebook" value={rsFacebook}
                  onChange={e => setRsFacebook(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">�YZ� TikTok</label>
                <input type="text" placeholder="@tu_local" value={rsTiktok}
                  onChange={e => setRsTiktok(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">�YO� Sitio Web</label>
                <input type="url" placeholder="https://tuweb.com" value={rsWebsite}
                  onChange={e => setRsWebsite(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-700" />
              </div>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveAppearance}
                disabled={isSavingAppearance || (slugEditing && (slugStatus === 'taken' || slugStatus === 'invalid'))}
                className="bg-[#00275B] hover:bg-[#003d8a] text-white font-bold text-sm px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg transition-all active:scale-95"
              >
                {isSavingAppearance ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSavingAppearance ? 'Guardando...' : 'Guardar Slug, Colores y Redes'}
              </button>
            </div>
          </div>

        </div>

        {/* Columna Derecha: Destacar Ofertas (1 Col) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6">
            <div>
              <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 fill-current" />
                Destacar Productos
              </h2>
              <p className="text-xs text-slate-400 font-medium mt-1">
                Destacar un producto en tu tienda comercial pública cuesta <span className="font-extrabold text-indigo-600">5 créditos</span>.
              </p>
            </div>

            <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto pr-1">
              {offers.map((o) => (
                <div 
                  key={o.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {o.product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          src={getOptimizedImageUrl(o.product.imageUrl, IMAGE_SIZES.productThumb)} 
                          alt={o.product.name} 
                          className="max-h-full max-w-full object-contain p-1" 
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-300 font-bold">N/D</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-slate-800 truncate max-w-[140px]">{o.product.name}</h4>
                      <p className="text-[10px] text-slate-400 font-medium">${o.wholesalePrice} x {o.product.unitType}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleFeatured(o.id)}
                    disabled={featuredLoading !== null}
                    className={`text-[10px] font-black uppercase tracking-wider py-2.5 px-4 min-h-[44px] rounded-xl transition-all shadow-sm ${
                      o.isFeatured
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100'
                    }`}
                  >
                    {featuredLoading === o.id ? '...' : o.isFeatured ? 'Destacado' : 'Destacar'}
                  </button>
                </div>
              ))}

              {offers.length === 0 && (
                <div className="text-center py-8 flex flex-col items-center justify-center gap-2">
                  <AlertCircle className="w-8 h-8 text-slate-300" />
                  <p className="text-xs font-bold text-slate-400">No tenés ofertas activas para destacar.</p>
                  <a href="/mayorista/ofertas/crear" className="text-xs font-bold text-indigo-600 underline">Cargar Oferta</a>
                </div>
              )}
            </div>

            {/* Botón de Previsualización */}
            <div className="border-t border-slate-100 pt-4 mt-2">
              <a
                href={`/mayorista/tienda/${page.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-xl transition-all tracking-wider uppercase flex items-center justify-center gap-2 shadow"
              >
                <Eye className="w-4 h-4" />
                Previsualizar Tienda
              </a>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

