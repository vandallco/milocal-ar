// src/app/mayorista/creditos/CreditosClientView.tsx
'use client';

import React, { useState } from 'react';
import { 
  Coins, Copy, Check, UploadCloud, HelpCircle, Info, 
  ArrowUpRight, FileText, CheckCircle2, AlertTriangle, CreditCard, ChevronRight 
} from 'lucide-react';
import { RCButton, RCCard, RCBadge, RCModal, RCEmptyState } from '@/components/ui/racing-club';
import { purchaseCreditPackage, uploadPaymentProof } from '@/app/actions/credits/purchase';
import { createMercadoPagoPreference } from '@/app/actions/credits/createMPPreference';

interface Package {
  id: number;
  name: string;
  credits: number;
  priceARS: number;
  bonusCredits: number;
}

interface Purchase {
  id: number;
  packageName: string;
  credits: number;
  priceARS: number;
  status: string;
  paymentMethod: string;
  proofUrl: string | null;
  notes: string | null;
  createdAt: string;
}

interface BankData {
  cbu: string;
  alias: string;
  cuit: string;
  beneficiary: string;
  bank: string;
}

interface CreditosClientViewProps {
  balance: number;
  packages: Package[];
  purchases: Purchase[];
  bankData: BankData;
  isDemoMode?: boolean;
  hasMpToken?: boolean;
}

export default function CreditosClientView({ 
  balance, 
  packages, 
  purchases, 
  bankData,
  isDemoMode = false,
  hasMpToken = false
}: CreditosClientViewProps) {
  // Modales
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [activePurchase, setActivePurchase] = useState<Purchase | null>(null);
  
  // Estados de copiado
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Estados de carga de comprobante
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Estado para la compra en proceso
  const [purchasing, setPurchasing] = useState(false);
  const [mpLoading, setMpLoading] = useState(false);

  // Copiar datos bancarios al portapapeles
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Iniciar la compra del paquete
  const handleInitiatePurchase = async () => {
    if (!selectedPackage) return;
    setPurchasing(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await purchaseCreditPackage(selectedPackage.id);
      if (res.success && res.purchase) {
        setActionSuccess(`¡Pedido de compra creado! Realizá la transferencia bancaria y cargá el comprobante a continuación.`);
        // Transicionar al modal de subir comprobante para la compra recién creada
        setActivePurchase(res.purchase);
        setSelectedPackage(null); // Cerrar modal de compra
      } else {
        setActionError(res.error || 'Ocurrió un error al iniciar la compra.');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error de conexión.');
    } finally {
      setPurchasing(false);
    }
  };

  // Pagar con MercadoPago
  const handleMercadoPago = async () => {
    if (!selectedPackage) return;
    setMpLoading(true);
    setActionError(null);
    try {
      const res = await createMercadoPagoPreference(selectedPackage.id);
      if (res.success && res.init_point) {
        if (res.isDemoMode) {
          // En Demo: mostrar aviso y cerrar modal
          setActionSuccess('(Demo) Pago con MercadoPago simulado. En producción te redirigiría al checkout.');
          setSelectedPackage(null);
        } else {
          // En Prod: redirigir al checkout de MP
          window.location.href = res.init_point;
        }
      } else {
        setActionError(res.error || 'No se pudo iniciar el pago con MercadoPago.');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error de conexión.');
    } finally {
      setMpLoading(false);
    }
  };

  // Enviar el comprobante de pago
  const handleUploadProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePurchase || !proofFile) return;

    setUploading(true);
    setActionError(null);
    setActionSuccess(null);

    const formData = new FormData();
    formData.append('purchaseId', activePurchase.id.toString());
    formData.append('proofFile', proofFile);

    try {
      const res = await uploadPaymentProof(formData);
      if (res.success) {
        setActionSuccess(res.message || '¡Comprobante subido con éxito!');
        setProofFile(null);
        setTimeout(() => {
          setActivePurchase(null);
          setActionSuccess(null);
        }, 3000);
      } else {
        setActionError(res.error || 'Ocurrió un error al subir el comprobante.');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error en el servidor al subir el archivo.');
    } finally {
      setUploading(false);
    }
  };

  // Mapeo de estados de compra a badges estilizados
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <RCBadge variant="success">Aprobado</RCBadge>;
      case 'rejected':
        return <RCBadge variant="danger">Rechazado</RCBadge>;
      case 'pending':
      default:
        return <RCBadge variant="warning">Pendiente</RCBadge>;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 bg-slate-50 min-h-screen text-slate-800 pb-20">
      
      {/* HEADER DE SALDO */}
      <header className="bg-gradient-to-br from-[#7BB3D9] via-[#4A90B8] to-[#4A90B8] text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
        {/* Adornos de fondo */}
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-15">
          <Coins className="w-64 h-64 text-white" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#D6EBF7]">Saldo de la Cuenta</span>
            <div className="flex items-center gap-2.5">
              <Coins className="w-8 h-8 text-[#D6EBF7]" />
              <h1 className="text-3xl font-black tracking-tight">{balance} créditos</h1>
            </div>
            <p className="text-[10px] text-[#D6EBF7]/85 font-medium">Usalos para destacar tus ofertas y enviar difusiones masivas por WhatsApp.</p>
          </div>
          <RCButton 
            variant="light" 
            className="text-xs font-black uppercase tracking-wider py-2.5 px-5 min-h-[44px] rounded-2xl bg-white text-[#4A90B8] hover:bg-[#D6EBF7] flex items-center justify-center"
            onClick={() => {
              const el = document.getElementById('paquetes-compra');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Comprar Créditos
          </RCButton>
        </div>
      </header>

      {/* PAQUETES DISPONIBLES */}
      <section id="paquetes-compra" className="space-y-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-tight text-slate-800">Paquetes de Créditos</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ahorrá comprando paquetes más grandes</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <RCCard 
              key={pkg.id} 
              className="flex flex-col justify-between border-slate-100/80 hover:border-[#7BB3D9] transition-all p-6 rounded-2xl relative overflow-hidden"
            >
              {pkg.bonusCredits > 0 && (
                <div className="absolute top-3 right-3 bg-emerald-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                  +{pkg.bonusCredits} extra!
                </div>
              )}

              <div className="space-y-3">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">{pkg.name}</span>
                <div>
                  <span className="text-3xl font-black text-slate-800">{pkg.credits + pkg.bonusCredits}</span>
                  <span className="text-xs font-black text-slate-400 ml-1">créditos</span>
                </div>
                {pkg.bonusCredits > 0 && (
                  <p className="text-[9px] text-emerald-600 font-black uppercase">
                    ({pkg.credits} base + {pkg.bonusCredits} de regalo)
                  </p>
                )}
              </div>

              <div className="pt-6 border-t border-slate-100/80 mt-6 flex flex-col gap-2 w-full">
                <div className="flex justify-between items-center w-full mb-1">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Precio total</span>
                  <span className="text-base font-black text-[#4A90B8]">${pkg.priceARS.toLocaleString('es-AR')}</span>
                </div>
                
                {(isDemoMode || !hasMpToken) && (
                  <div className="text-center bg-amber-50 text-amber-800 text-[8px] font-black py-0.5 rounded uppercase tracking-wider">
                    Modo demostración �?" pago simulado
                  </div>
                )}
                
                <div className="flex gap-2 w-full">
                  <RCButton 
                    size="sm"
                    variant="outline"
                    className="flex-1 rounded-xl font-bold uppercase text-[9px] tracking-wider py-2 border-[#4A90B8] text-[#4A90B8] hover:bg-[#D6EBF7]"
                    onClick={() => setSelectedPackage(pkg)}
                  >
                    �Y�� Transferencia
                  </RCButton>
                  <RCButton 
                    size="sm"
                    className="flex-1 rounded-xl font-bold uppercase text-[9px] tracking-wider py-2 bg-[#009EE3] hover:bg-[#007fc0] text-white border-0"
                    loading={mpLoading && selectedPackage?.id === pkg.id}
                    onClick={async () => {
                      setSelectedPackage(pkg);
                      setMpLoading(true);
                      setActionError(null);
                      try {
                        const res = await createMercadoPagoPreference(pkg.id);
                        if (res.success && res.init_point) {
                          if (res.isDemoMode) {
                            setActionSuccess('(Demo) Pago con MercadoPago simulado. En producción te redirigiría al checkout.');
                            // Acreditar simulado en el historial redirigiendo
                            window.location.href = res.init_point;
                          } else {
                            window.location.href = res.init_point;
                          }
                        } else {
                          setActionError(res.error || 'No se pudo iniciar el pago con MercadoPago.');
                        }
                      } catch (err: any) {
                        setActionError(err.message || 'Error de conexión.');
                      } finally {
                        setMpLoading(false);
                        setSelectedPackage(null);
                      }
                    }}
                  >
                    �Y'� MercadoPago
                  </RCButton>
                </div>
              </div>
            </RCCard>
          ))}
        </div>
      </section>

      {/* HISTORIAL Y COMPROBANTES */}
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-black uppercase tracking-tight text-slate-800">Historial de Compras</h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Estado de tus transferencias y solicitudes</p>
        </div>

        {actionSuccess && (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-bold rounded-2xl p-4 flex gap-2 items-center">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
        )}

        <RCCard className="p-0 overflow-hidden border-slate-100">
          {/* Desktop: tabla */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs font-bold text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 text-left">
                  <th className="p-4">Fecha</th>
                  <th className="p-4">Paquete</th>
                  <th className="p-4">Créditos</th>
                  <th className="p-4">Importe</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4 text-right">Comprobante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 text-[10px] text-slate-400">
                      {new Date(purchase.createdAt).toLocaleDateString('es-AR')}
                    </td>
                    <td className="p-4 font-black text-slate-800">{purchase.packageName}</td>
                    <td className="p-4">{purchase.credits} cr</td>
                    <td className="p-4 text-[#4A90B8]">${purchase.priceARS.toLocaleString('es-AR')}</td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1 items-start">
                        {renderStatusBadge(purchase.status)}
                        {purchase.notes && (
                          <span className="text-[9px] text-slate-400 font-medium block max-w-xs">{purchase.notes}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      {purchase.status !== 'approved' && (
                        <div className="flex justify-end items-center">
                          {purchase.proofUrl ? (
                            <a 
                              href={purchase.proofUrl} 
                              target="_blank" 
                              rel="noreferrer"
                              className="text-[10px] text-primary hover:underline flex items-center gap-1 justify-end font-black uppercase min-h-[44px]"
                            >
                              <FileText className="w-3.5 h-3.5" /> Ver Recibo
                            </a>
                          ) : (
                            <RCButton 
                              variant="outline" 
                              size="sm" 
                              className="text-[9px] font-black uppercase tracking-wider py-2.5 px-4 min-h-[44px] rounded-lg flex items-center gap-1"
                              onClick={() => {
                                setActionError(null);
                                setActionSuccess(null);
                                setActivePurchase(purchase);
                              }}
                            >
                              <UploadCloud className="w-3.5 h-3.5" /> Subir
                            </RCButton>
                          )}
                        </div>
                      )}
                      {purchase.status === 'approved' && purchase.proofUrl && (
                        <a 
                          href={purchase.proofUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] text-slate-400 hover:text-primary transition-colors flex items-center gap-1 justify-end min-h-[44px]"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-500" /> Transferencia aprobada
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
                {purchases.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10">
                      <RCEmptyState 
                        icon={<CreditCard className="w-6 h-6" />}
                        title="Sin compras de créditos"
                        description="Aún no has solicitado la compra de créditos. Elegí un paquete arriba para empezar."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <div className="md:hidden space-y-3 p-4 bg-slate-50/50">
            {purchases.map(p => (
              <div key={p.id} className="bg-white rounded-xl p-4 border border-slate-100 space-y-2 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-sm text-slate-800">{p.packageName}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                      {new Date(p.createdAt).toLocaleDateString('es-AR')}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {renderStatusBadge(p.status)}
                    {p.notes && (
                      <span className="text-[9px] text-slate-400 font-medium block max-w-xs text-right">{p.notes}</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-50">
                  <span className="text-slate-500 font-bold">{p.credits} créditos</span>
                  <span className="font-black text-[#4A90B8]">${p.priceARS.toLocaleString('es-AR')}</span>
                </div>
                
                {/* Comprobante en Mobile */}
                <div className="pt-2 border-t border-slate-50 flex justify-end">
                  {p.status !== 'approved' && (
                    <div className="w-full flex justify-end">
                      {p.proofUrl ? (
                        <a 
                          href={p.proofUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] text-[#4A90B8] hover:underline flex items-center gap-1 justify-end font-black uppercase min-h-[44px]"
                        >
                          <FileText className="w-3.5 h-3.5" /> Ver Recibo
                        </a>
                      ) : (
                        <RCButton 
                          variant="outline" 
                          size="sm" 
                          className="text-[9px] font-black uppercase tracking-wider py-2.5 px-4 min-h-[44px] rounded-lg flex items-center gap-1 w-full justify-center"
                          onClick={() => {
                            setActionError(null);
                            setActionSuccess(null);
                            setActivePurchase(p);
                          }}
                        >
                          <UploadCloud className="w-3.5 h-3.5" /> Subir Comprobante
                        </RCButton>
                      )}
                    </div>
                  )}
                  {p.status === 'approved' && p.proofUrl && (
                    <a 
                      href={p.proofUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[10px] text-slate-400 hover:text-primary transition-colors flex items-center gap-1 justify-end min-h-[44px]"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500" /> Aprobada
                    </a>
                  )}
                </div>
              </div>
            ))}
            {purchases.length === 0 && (
              <RCEmptyState 
                icon={<CreditCard className="w-6 h-6" />}
                title="Sin compras de créditos"
                description="Aún no has solicitado la compra de créditos. Elegí un paquete arriba para empezar."
              />
            )}
          </div>
        </RCCard>
      </section>

      {/* SECCI�"N FAQ (PREGUNTAS FRECUENTES) */}
      <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <HelpCircle className="w-5 h-5 text-[#7BB3D9]" />
          <div>
            <h3 className="text-xs font-black uppercase tracking-tight text-slate-800">Preguntas Frecuentes</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Cómo funciona el sistema de créditos</p>
          </div>
        </div>

        <div className="space-y-4 divide-y divide-slate-100">
          <div className="pt-3 first:pt-0">
            <h4 className="text-xs font-black text-slate-800">¿Para qué sirven los créditos?</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Los créditos son la moneda interna de MiLocal.ar que te permite promocionar tus ofertas para llegar a más clientes. 
              Por ejemplo: publicar una oferta y difundirla por WhatsApp consume 3 créditos. Destacar tu oferta en el top 3 de minoristas 
              cuesta 5 créditos al día, y activar una oferta flash especial cuesta 5 créditos por evento.
            </p>
          </div>

          <div className="pt-3">
            <h4 className="text-xs font-black text-slate-800">¿Cuánto tardan en acreditarse las compras por transferencia?</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Una vez que creás la solicitud y cargás la imagen del comprobante de transferencia bancaria, nuestro equipo 
              de administración validará la transacción en la cuenta bancaria. Este proceso demora entre 15 minutos y 2 horas 
              en horarios comerciales. Recibirás una notificación en la app apenas tus créditos estén disponibles.
            </p>
          </div>

          <div className="pt-3">
            <h4 className="text-xs font-black text-slate-800">¿Los créditos tienen vencimiento?</h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              No, los créditos que compras no vencen y quedan acumulados en tu saldo de cuenta de forma indefinida hasta que 
              decidas consumirlos.
            </p>
          </div>
        </div>
      </section>

      {/* MODAL 1: CONFIRMAR COMPRA / INSTRUCCIONES BANCARIAS */}
      <RCModal
        isOpen={selectedPackage !== null && !mpLoading}
        onClose={() => setSelectedPackage(null)}
        title="Confirmar Pedido de Créditos"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <RCButton variant="outline" size="sm" onClick={() => setSelectedPackage(null)}>
              Cancelar
            </RCButton>
            <RCButton
              size="sm"
              loading={purchasing}
              onClick={handleInitiatePurchase}
              className="border-[#4A90B8] text-[#4A90B8] hover:bg-[#D6EBF7] font-bold"
            >
              �Y�� Confirmar Transferencia
            </RCButton>
          </div>
        }
      >
        {selectedPackage && (
          <div className="space-y-4">
            <div className="bg-[#D6EBF7]/35 border border-[#7BB3D9]/20 rounded-xl p-4 flex justify-between items-center">
              <div>
                <span className="text-[9px] text-[#4A90B8] font-black uppercase tracking-wider block">Paquete Seleccionado</span>
                <span className="text-sm font-black text-slate-800">{selectedPackage.name}</span>
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-[#4A90B8]">{selectedPackage.credits + selectedPackage.bonusCredits} créditos</span>
                <span className="text-[10px] text-slate-400 font-bold block">ARS ${selectedPackage.priceARS.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">Datos de Pago (Transferencia)</span>
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3 text-xs font-bold text-slate-700">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <div>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">Banco</span>
                    <span>{bankData.bank}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <div>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">Beneficiario</span>
                    <span>{bankData.beneficiary}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <div>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">CUIT</span>
                    <span>{bankData.cuit}</span>
                  </div>
                  <RCButton 
                    variant="light" 
                    size="sm" 
                    className="p-2 px-3 min-h-[44px] min-w-[44px] rounded-lg text-[9px] flex items-center justify-center gap-1 font-black"
                    onClick={() => handleCopy(bankData.cuit, 'cuit')}
                  >
                    {copiedKey === 'cuit' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'cuit' ? 'Copiado' : 'Copiar'}
                  </RCButton>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <div>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">Alias</span>
                    <span className="text-primary">{bankData.alias}</span>
                  </div>
                  <RCButton 
                    variant="light" 
                    size="sm" 
                    className="p-2 px-3 min-h-[44px] min-w-[44px] rounded-lg text-[9px] flex items-center justify-center gap-1 font-black"
                    onClick={() => handleCopy(bankData.alias, 'alias')}
                  >
                    {copiedKey === 'alias' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'alias' ? 'Copiar' : 'Copiar'}
                  </RCButton>
                </div>

                <div className="flex justify-between items-center py-1">
                  <div>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">CBU</span>
                    <span className="font-mono text-[11px] tracking-tight">{bankData.cbu}</span>
                  </div>
                  <RCButton 
                    variant="light" 
                    size="sm" 
                    className="p-2 px-3 min-h-[44px] min-w-[44px] rounded-lg text-[9px] flex items-center justify-center gap-1 font-black"
                    onClick={() => handleCopy(bankData.cbu, 'cbu')}
                  >
                    {copiedKey === 'cbu' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'cbu' ? 'Copiar' : 'Copiar'}
                  </RCButton>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-100/50 rounded-xl p-3.5 flex gap-2.5 text-[10px] text-amber-800 font-bold">
              <Info className="w-4 h-4 shrink-0 text-amber-600" />
              <p>Al confirmar el pedido, quedará guardado en tu historial. Podrás transferir ahora o más tarde y subir el comprobante cuando lo realices.</p>
            </div>
          </div>
        )}
      </RCModal>

      {/* MODAL 2: CARGAR COMPROBANTE */}
      <RCModal
        isOpen={activePurchase !== null}
        onClose={() => {
          if (!uploading) {
            setActivePurchase(null);
            setActionError(null);
          }
        }}
        title="Subir Comprobante de Transferencia"
      >
        {activePurchase && (
          <form onSubmit={handleUploadProofSubmit} className="space-y-4">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex justify-between items-center text-xs font-bold">
              <div>
                <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider block">Transacción ID</span>
                <span className="text-slate-800">#{activePurchase.id} - {activePurchase.packageName}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-800 block">{activePurchase.credits} créditos</span>
                <span className="text-[#4A90B8]">${activePurchase.priceARS.toLocaleString('es-AR')}</span>
              </div>
            </div>

            {actionError && (
              <div className="bg-rose-50 border border-rose-100 text-rose-800 text-[11px] font-bold rounded-xl p-3 flex gap-2 items-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <span>{actionError}</span>
              </div>
            )}

            {actionSuccess && (
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-[11px] font-bold rounded-xl p-3 flex gap-2 items-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>{actionSuccess}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 block">Comprobante de Pago</label>
              
              <div className="border-2 border-dashed border-slate-200 hover:border-[#7BB3D9] rounded-2xl p-6 transition-all flex flex-col items-center justify-center bg-slate-50/50 cursor-pointer relative">
                <input 
                  type="file" 
                  accept="image/jpeg,image/png,image/webp" 
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setProofFile(file);
                      setActionError(null);
                    }
                  }}
                  required
                />
                <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                {proofFile ? (
                  <span className="text-xs font-black text-slate-800 text-center max-w-[200px] truncate">{proofFile.name}</span>
                ) : (
                  <>
                    <span className="text-xs font-bold text-slate-600 block text-center">Hacé click para seleccionar una imagen</span>
                    <span className="text-[9px] text-slate-400 font-bold mt-1">Formatos: JPG, PNG, WebP (Máx. 5MB)</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3">
              <RCButton 
                type="button" 
                variant="outline" 
                size="sm" 
                disabled={uploading} 
                onClick={() => {
                  setActivePurchase(null);
                  setActionError(null);
                }}
              >
                Cerrar
              </RCButton>
              <RCButton 
                type="submit" 
                size="sm" 
                loading={uploading}
                disabled={!proofFile}
              >
                Subir Comprobante
              </RCButton>
            </div>
          </form>
        )}
      </RCModal>

    </div>
  );
}

