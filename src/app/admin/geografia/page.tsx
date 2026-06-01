import { getGeoStructure, setGeoLimit } from "@/app/actions/admin-geo-actions";
import { revalidatePath } from "next/cache";

// VERSION_FIX: 1.0.1 - REDUNDANT_LAYOUT_REMOVED
export default async function AdminGeoConfigPage() {
  const geoData = await getGeoStructure();

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-12 pb-20 bg-[#F8FAFC]">
      
      {/* Header */}
      <div className="flex justify-between items-end bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 italic">Configuración de Red �?� MiLocal.Ar</p>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter italic uppercase">
            Límites <span className="text-[#7CB9E8]">Geográficos</span>
          </h1>
          <p className="text-slate-500 mt-4 max-w-md font-medium text-sm">
            Establece el radio máximo permitido (1-400km) para cada región. Los límites de ciudad anulan los de provincia.
          </p>
        </div>
        <div className="text-right">
           <div className="w-16 h-16 bg-[#00275B] rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 text-white">�Y-�️</div>
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Control de Cobertura</p>
        </div>
      </div>

      {/* Listado de Provincias */}
      <div className="space-y-6">
        {geoData.map((province) => (
          <div key={province.id} className="bg-white border border-slate-100 rounded-[2.5rem] shadow-sm overflow-hidden">
             <div className="bg-slate-50 p-8 border-b border-slate-100 flex justify-between items-center">
                <div>
                   <h3 className="text-xl font-black text-[#00275B] uppercase tracking-tight italic">{province.name}</h3>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Límite General de la Provincia</p>
                </div>
                <form action={async (formData) => {
                  "use server";
                  const limit = formData.get('limit') ? Number(formData.get('limit')) : null;
                  await setGeoLimit('PROVINCE', province.id, limit);
                }} className="flex gap-3">
                   <input 
                     name="limit"
                     type="number" 
                     defaultValue={province.maxRadiusKm || ''} 
                     placeholder="400 (Max)"
                     className="w-24 px-4 py-2 bg-white border border-slate-200 rounded-xl text-center font-black text-[#7CB9E8] outline-none focus:ring-2 focus:ring-[#7CB9E8]/30"
                   />
                   <button type="submit" className="bg-[#00275B] text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all">
                      Guardar
                   </button>
                </form>
             </div>

             <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {province.cities.map((city) => (
                  <div key={city.id} className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 flex justify-between items-center group hover:bg-white hover:border-[#7CB9E8]/30 transition-all">
                     <div>
                        <p className="text-xs font-black text-slate-700 uppercase tracking-tight">{city.name}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">Límite Local</p>
                     </div>
                     <form action={async (formData) => {
                       "use server";
                       const limit = formData.get('limit') ? Number(formData.get('limit')) : null;
                       await setGeoLimit('CITY', city.id, limit);
                     }} className="flex gap-2">
                        <input 
                          name="limit"
                          type="number" 
                          defaultValue={city.maxRadiusKm || ''} 
                          placeholder="---"
                          className="w-16 px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-center font-bold text-[#7CB9E8] text-xs outline-none"
                        />
                        <button type="submit" className="text-slate-400 hover:text-[#00275B] group-hover:block hidden font-black text-[9px] uppercase tracking-widest">
                           OK
                        </button>
                     </form>
                  </div>
                ))}
             </div>
          </div>
        ))}
      </div>

    </div>
  );
}

