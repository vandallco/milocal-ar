import { Metadata } from 'next';
import { Suspense } from 'react';
import UniversalHeader from '@/components/shared/UniversalHeader';

export const metadata: Metadata = {
  title: 'Términos y Condiciones de Uso �?" MiLocal.ar',
  description: 'Términos y condiciones legales que regulan el uso de la plataforma B2B de comercio mayorista MiLocal.ar.',
};

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Suspense fallback={null}>
        <UniversalHeader role="MINORISTA" userName="" />
      </Suspense>
      <main className="flex-1 max-w-4xl w-full mx-auto py-12 px-6">
        <div className="bg-white p-8 md:p-12 rounded-3xl border border-slate-100 shadow-sm space-y-8">
          
          <div className="border-b border-slate-100 pb-6">
            <span className="text-xs font-bold text-[#FF5C39] uppercase tracking-wider block">Área Legal</span>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight mt-1">Términos y Condiciones</h1>
            <p className="text-sm text-slate-400 mt-2">�sltima actualización: 29 de mayo de 2026</p>
          </div>

          <div className="prose prose-slate max-w-none text-slate-600 space-y-6 text-sm leading-relaxed">
            
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">1. Aceptación de los Términos</h2>
              <p>
                Al acceder, registrarse o utilizar la plataforma <strong>MiLocal.ar</strong> (en adelante, la "Plataforma"), usted acepta estar sujeto a los presentes Términos y Condiciones. Si no está de acuerdo con alguna de las disposiciones, le sugerimos abstenerse de utilizar el sitio.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">2. Naturaleza del Servicio</h2>
              <p>
                MiLocal.ar es una plataforma digital de intermediación comercial B2B (Business-to-Business) que conecta de forma directa a fabricantes, distribuidores y mayoristas (en adelante, "Vendedores") con comercios minoristas, almacenes y kioscos (en adelante, "Compradores"). 
              </p>
              {/* TODO: CONTENIDO LEGAL A DEFINIR POR EL ASESOR LEGAL DEL USUARIO */}
              <p className="italic text-slate-400">
                Nota: La Plataforma actúa exclusivamente como intermediario digital y no forma parte del contrato de compraventa, logística ni facturación final entre las partes.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">3. Registro de Cuentas Comerciales</h2>
              <p>
                El registro en la plataforma está restringido a entidades comerciales y personas humanas con actividad comercial activa (CUIT/CUIL). Al registrarse, usted declara bajo juramento contar con las facultades legales necesarias para representar al comercio registrado.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">4. Lógica de Pagos y Split de Comisión (Mercado Pago)</h2>
              <p>
                Los pagos realizados a través del sistema de Mercado Pago se procesan bajo el esquema de Split de Pagos (Marketplace). La Plataforma retiene un porcentaje de comisión administrativa por el uso del servicio técnico ( take rate del 5% o según acuerdo contractual específico), transfiriendo de forma inmediata el saldo correspondiente al Vendedor mayorista.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">5. Políticas de Envío y Devoluciones</h2>
              <p>
                Los tiempos, costos y políticas de entrega a domicilio o retiro por local son definidos de forma autónoma por cada Vendedor y se muestran explícitamente en el checkout. Cualquier reclamo relacionado con faltantes, roturas o calidad del producto debe resolverse directamente entre el Vendedor y el Comprador minorista.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">6. Limitación de Responsabilidad</h2>
              <p>
                MiLocal.ar no se responsabiliza por daños indirectos, pérdida de ganancias, devaluación de inventario o fallas de suministro que resulten de las transacciones comerciales acordadas a través de la Plataforma.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">7. Jurisdicción Aplicable</h2>
              <p>
                Para cualquier controversia que pudiera suscitarse en relación con el uso de la Plataforma, las partes se someten a la jurisdicción de los Tribunales Ordinarios en lo Comercial de la República Argentina.
              </p>
            </section>

          </div>

        </div>
      </main>
    </div>
  );
}

