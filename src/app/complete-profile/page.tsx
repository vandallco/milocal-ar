"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { completeOAuthProfile } from "@/app/actions/auth";
import { Role } from "@prisma/client";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("@/components/shared/LocationPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-64 bg-slate-900 border border-white/5 rounded-2xl animate-pulse flex items-center justify-center font-bold text-slate-500 text-[10px] uppercase tracking-wider">
      Cargando mapa interactivo...
    </div>
  )
});

export default function CompleteProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const router = useRouter();
  const [formData, setFormData] = useState({
    storeName: "",
    city: "",
    role: "MINORISTA" as Role,
    address: "",
    cuit: "",
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const res = await completeOAuthProfile({
      ...formData,
      latitude: coords?.lat,
      longitude: coords?.lng,
    });

    if (res.success) {
      await updateSession();
      const role = formData.role.toLowerCase();
      if (role === "admin") router.push("/admin");
      else if (role === "fabrica") router.push("/fabrica");
      else if (role === "mayorista") router.push("/mayorista");
      else router.push("/minorista");
    } else {
      setError(res.error || "Error al guardar.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 overflow-hidden relative">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-30" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-900 rounded-full blur-[120px] opacity-20" />
      </div>

      <div className="w-full max-w-lg bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-[3rem] p-10 md:p-14 relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-white tracking-tight mb-2">
            Completá tu perfil
          </h1>
          <p className="text-sm text-[#7CB9E8]/40">
            Configurá tu cuenta para acceder a la plataforma
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs p-4 rounded-2xl text-center font-bold mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              Rol
            </label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-black text-xs appearance-none"
            >
              <option value="MINORISTA">MINORISTA (Punto de Venta)</option>
              <option value="MAYORISTA">MAYORISTA (Distribuidor)</option>
              <option value="FABRICA">FABRICA (Producción)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              Nombre del Negocio
            </label>
            <input
              name="storeName"
              value={formData.storeName}
              onChange={handleChange}
              required
              placeholder="Ej: Despensa Don Pedro"
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-700"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              Ciudad
            </label>
            <input
              name="city"
              value={formData.city}
              onChange={handleChange}
              required
              placeholder="Ej: Salta"
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-700"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              Dirección (opcional)
            </label>
            <input
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Calle y número"
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-700"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              CUIT (opcional)
            </label>
            <input
              name="cuit"
              value={formData.cuit}
              onChange={handleChange}
              placeholder="XX-XXXXXXXX-X"
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-700"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-widest ml-2">
              Ubicación en el mapa (opcional)
            </label>
            <LocationPicker
              onChange={(lat, lng) => setCoords({ lat, lng })}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#7CB9E8] hover:bg-white text-slate-900 font-black text-xs py-5 rounded-2xl transition-all disabled:opacity-50 uppercase tracking-widest active:scale-95"
          >
            {isLoading ? "Guardando..." : "[ COMPLETAR PERFIL ]"}
          </button>
        </form>
      </div>
    </div>
  );
}

