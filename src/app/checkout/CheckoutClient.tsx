'use client';

import { useState, useTransition } from 'react';
import { createCheckout } from '@/app/actions/checkout';
import { toast } from 'sonner';
import { 
  ShoppingBag, 
  MapPin, 
  FileText, 
  CreditCard, 
  ArrowRight, 
  Building, 
  Truck,
  Loader2 
} from 'lucide-react';

interface CheckoutClientProps {
  offer: {
    id: string;
    wholesalePrice: number;
    flashDealEnabled: boolean;
    flashDealPrice: number | null;
    wholesaler: {
      id: string;
      storeName: string;
      offersDelivery: boolean;
      deliveryCost: number | null;
      address: string | null;
    };
    product: {
      name: string;
      brand: string;
      images: string[];
    };
  };
  quantity: number;
  userAddress: string;
}

export default function CheckoutClient({ offer, quantity, userAddress }: CheckoutClientProps) {
  const [deliveryType, setDeliveryType] = useState<'RETIRO' | 'DOMICILIO'>('RETIRO');
  const [shippingAddress, setShippingAddress] = useState(userAddress || '');
  const [notes, setNotes] = useState('');
  const [isPending, startTransition] = useTransition();

  const isFlashActive = offer.flashDealEnabled && offer.flashDealPrice;
  const unitPrice = isFlashActive ? Number(offer.flashDealPrice) : Number(offer.wholesalePrice);
  const subtotal = unitPrice * quantity;
  const shippingCost = deliveryType === 'DOMICILIO' && offer.wholesaler.offersDelivery
    ? Number(offer.wholesaler.deliveryCost || 0)
    : 0;
  const total = subtotal + shippingCost;

  const handlePay = () => {
    if (deliveryType === 'DOMICILIO' && (!shippingAddress || shippingAddress.trim().length < 5)) {
      toast.error('Por favor, ingresá una dirección de entrega válida.');
      return;
    }

    startTransition(async () => {
      try {
        const res = await createCheckout({
          offerId: offer.id,
          quantity,
          deliveryType,
          shippingAddress: deliveryType === 'DOMICILIO' ? shippingAddress : undefined,
          notes: notes || undefined,
        });

        if (res.success && res.initPoint) {
          toast.success('¡Pedido creado! Redirigiendo al checkout seguro...');
          // Redirigir a Mercado Pago
          window.location.href = res.initPoint;
        } else {
          toast.error(res.error || 'Ocurrió un error al procesar el pago.');
        }
      } catch (err: any) {
        toast.error(err.message || 'Error de red o del servidor.');
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto py-8 px-4">
      {/* Columna Izquierda: Opciones de Entrega y Datos */}
      <div className="lg:col-span-8 space-y-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#FF5C39]" />
          Detalles de Entrega
        </h2>

        {/* Tipo de Entrega */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <label className="text-sm font-semibold text-slate-600 block">Método de entrega</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Opción Retiro */}
            <button
              type="button"
              onClick={() => setDeliveryType('RETIRO')}
              className={`flex items-start p-4 rounded-xl border text-left transition-all ${
                deliveryType === 'RETIRO'
                  ? 'border-[#FF5C39] bg-orange-50/30 ring-1 ring-[#FF5C39]'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Building className={`w-5 h-5 mr-3 mt-0.5 ${deliveryType === 'RETIRO' ? 'text-[#FF5C39]' : 'text-slate-400'}`} />
              <div>
                <span className="font-bold text-slate-800 block text-sm">Retiro en Local</span>
                <span className="text-xs text-slate-500 block mt-1">
                  Retirás gratis en {offer.wholesaler.storeName}
                </span>
                {offer.wholesaler.address && (
                  <span className="text-xs text-slate-400 block mt-1 italic">
                    Ubicación: {offer.wholesaler.address}
                  </span>
                )}
              </div>
            </button>

            {/* Opción Domicilio */}
            <button
              type="button"
              disabled={!offer.wholesaler.offersDelivery}
              onClick={() => setDeliveryType('DOMICILIO')}
              className={`flex items-start p-4 rounded-xl border text-left transition-all ${
                !offer.wholesaler.offersDelivery ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''
              } ${
                deliveryType === 'DOMICILIO'
                  ? 'border-[#FF5C39] bg-orange-50/30 ring-1 ring-[#FF5C39]'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Truck className={`w-5 h-5 mr-3 mt-0.5 ${deliveryType === 'DOMICILIO' ? 'text-[#FF5C39]' : 'text-slate-400'}`} />
              <div>
                <span className="font-bold text-slate-800 block text-sm">Envío a Domicilio</span>
                <span className="text-xs text-slate-500 block mt-1">
                  {offer.wholesaler.offersDelivery 
                    ? `Costo de envío: $${Number(offer.wholesaler.deliveryCost || 0).toLocaleString('es-AR')}`
                    : 'Este proveedor no realiza envíos'
                  }
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Dirección de Entrega (si es Domicilio) */}
        {deliveryType === 'DOMICILIO' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <MapPin className="w-4 h-4 text-[#FF5C39]" />
              Dirección de envío
            </div>
            <input
              type="text"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Ej: Av. Rivadavia 1234, Piso 3 Dpto B, CABA"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FF5C39] focus:ring-1 focus:ring-[#FF5C39] text-sm text-slate-800 transition-colors"
            />
            <p className="text-xs text-slate-400">
              Asegurá que la dirección sea clara y tenga indicaciones si es necesario.
            </p>
          </div>
        )}

        {/* Notas del pedido */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <FileText className="w-4 h-4 text-[#FF5C39]" />
            Notas opcionales para el vendedor
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Horarios de entrega, aclaración sobre el timbre, etc..."
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FF5C39] focus:ring-1 focus:ring-[#FF5C39] text-sm text-slate-800 resize-none transition-colors"
            maxLength={500}
          />
        </div>
      </div>

      {/* Columna Derecha: Resumen de Compra */}
      <div className="lg:col-span-4 space-y-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#FF5C39]" />
          Resumen de Compra
        </h2>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-md space-y-6 sticky top-6">
          {/* Producto */}
          <div className="flex gap-4">
            <div className="w-16 h-16 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 overflow-hidden flex-shrink-0">
              {offer.product.images?.[0] ? (
                <img 
                  src={offer.product.images[0]} 
                  alt={offer.product.name} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <ShoppingBag className="w-6 h-6 text-slate-300" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm line-clamp-2 leading-tight">
                {offer.product.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{offer.product.brand}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1">x{quantity} unidad{quantity > 1 ? 's' : ''}</p>
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Vendedor */}
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Proveedor</span>
            <span className="font-bold text-slate-800">{offer.wholesaler.storeName}</span>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Detalle de precios */}
          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>${subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
            </div>
            
            <div className="flex justify-between text-slate-500">
              <span>Costo de envío</span>
              <span>
                {shippingCost > 0 
                  ? `$${shippingCost.toLocaleString('es-AR', { minimumFractionDigits: 2 })}` 
                  : 'Gratis'
                }
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex justify-between text-slate-800 font-bold text-lg pt-1">
              <span>Total final</span>
              <span className="text-[#FF5C39]">
                ${total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Botón de pago */}
          <button
            type="button"
            disabled={isPending}
            onClick={handlePay}
            className="w-full py-4 px-6 bg-gradient-to-r from-[#FF5C39] to-[#FF8C42] text-white font-bold rounded-2xl shadow-lg shadow-orange-500/20 hover:opacity-95 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Procesando...</span>
              </>
            ) : (
              <>
                <span>Pagar con Mercado Pago</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>

          <p className="text-[10px] text-slate-400 text-center leading-relaxed">
            Al hacer clic, serás redirigido a la pasarela de Mercado Pago para concretar el pago de forma 100% segura.
          </p>
        </div>
      </div>
    </div>
  );
}

