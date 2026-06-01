import { Metadata } from 'next';
import { Suspense } from 'react';
import UniversalHeader from '@/components/shared/UniversalHeader';

export const metadata: Metadata = {
  title: 'Política de Privacidad �?" MiLocal.ar',
  description: 'Política de privacidad y protección de datos personales de la plataforma MiLocal.ar conforme a la Ley de Protección de Datos Personales de Argentina.',
};

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Suspense fallback={null}>
        <UniversalHeader role="MINORISTA" userName="" />
      </Suspense>
      <main className="flex-1 max-w-4xl w-full mx-auto py-12 px-6">
        <div className="bg-white p-8 md:p-12 rounded-3xl border border-slate-100 shadow-sm space-y-8">
          
          <div className="border-b border-slate-100 pb-6">
            <span className="text-xs font-bold text-[#FF5C39] uppercase tracking-wider block">Área Legal</span>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight mt-1">Política de Privacidad</h1>
            <p className="text-sm text-slate-400 mt-2">�sltima actualización: 29 de mayo de 2026</p>
          </div>

          <div className="prose prose-slate max-w-none text-slate-600 space-y-6 text-sm leading-relaxed">
            
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">1. Compromiso de Privacidad</h2>
              <p>
                En <strong>MiLocal.ar</strong> (en adelante, la "Plataforma"), protegemos los datos personales de nuestros usuarios. Esta política describe cómo recopilamos, almacenamos y utilizamos su información comercial y personal en conformidad con la Ley N° 25.326 de Protección de Datos Personales de la República Argentina.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">2. Información Recopilada</h2>
              <p>
                Recopilamos los siguientes datos necesarios para proveer los servicios comerciales de la plataforma:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Datos del Perfil Comercial: Nombre del comercio (Razón Social o Fantasía), CUIT, dirección física, geolocalización y números de contacto (WhatsApp).</li>
                <li>Datos de Autenticación: Correo electrónico y contraseñas (encriptadas con hash seguro).</li>
                <li>Datos Transaccionales: Historial de pedidos realizados, montos y preferencias de Mercado Pago.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">3. Finalidad del Tratamiento de Datos</h2>
              <p>
                Los datos recolectados se utilizan exclusivamente para:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Posibilitar la conexión física y el cálculo del radio de envío de mercadería entre mayoristas y minoristas.</li>
                <li>Enviar notificaciones críticas sobre el ciclo de vida del pedido (por email y WhatsApp).</li>
                <li>Mapear el split de pagos y liquidar transacciones a través de Mercado Pago.</li>
                <li>Monitorear la seguridad perimetral y prevenir actividades fraudulentas o ataques cibernéticos.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">4. Compartir Información con Terceros</h2>
              <p>
                La Plataforma compartirá la dirección de entrega y el número de contacto únicamente con el Vendedor mayorista asignado al pedido para concretar la logística física de la transacción. No vendemos ni compartimos sus datos con agencias publicitarias de terceros.
              </p>
              {/* TODO: REVISAR CON EL AAIP (�"RGANO DE CONTROL DE ARGENTINA) SI APLICA ALG�sN TRATAMIENTO ADICIONAL */}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">5. Derechos ARCO</h2>
              <p>
                De acuerdo con la legislación vigente, usted tiene derecho a acceder, rectificar, actualizar o solicitar la supresión de sus datos personales de nuestras bases de datos en cualquier momento. Para ejercer estos derechos, puede comunicarse directamente con nuestro correo de contacto de soporte.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-800">6. Seguridad de la Información</h2>
              <p>
                Implementamos cifrado SSL en todo el tráfico de la red perimetral (vía Cloudflare), cookies con atributos <strong>HttpOnly</strong> y <strong>Secure</strong> para la gestión de tokens, y almacenamiento seguro con encriptación en Supabase para mitigar riesgos de filtraciones de datos.
              </p>
            </section>

          </div>

        </div>
      </main>
    </div>
  );
}

