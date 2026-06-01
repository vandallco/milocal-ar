"use client";

import { useState, useCallback, useRef } from "react";

type ImportPhase = "idle" | "validating" | "preview" | "importing" | "done";

interface ValidationResult {
  valid: boolean;
  validCount: number;
  totalRows: number;
  errors: { row: number; field: string; message: string }[];
  preview: { name: string; brand: string; price: number; stock: number; isActive: boolean }[];
}

interface ImportResult {
  created: number;
  failed: number;
  errors: { row: number; message: string }[];
}

export default function ImportarProductos({ onDone }: { onDone?: () => void }) {
  const [phase, setPhase] = useState<ImportPhase>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [createAsDraft, setCreateAsDraft] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // �"?�"? Descargar template �"?�"?
  const handleDownloadTemplate = () => {
    window.open("/api/productos/import?template=1", "_blank");
  };

  // �"?�"? Selección de archivo �"?�"?
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.endsWith(".csv")) { setError("Solo se aceptan archivos .csv."); return; }
    setFile(f);
    setError("");
    setValidation(null);
    setResult(null);
  };

  // �"?�"? Drag & Drop �"?�"?
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f?.name.endsWith(".csv")) { setError("Solo archivos .csv."); return; }
    setFile(f);
    setError("");
    setValidation(null);
    setResult(null);
  }, []);

  // �"?�"? Validar CSV �"?�"?
  const handleValidate = async () => {
    if (!file) return;
    setPhase("validating");
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/productos/import?action=validate", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Error de validación."); setPhase("idle"); return; }
      setValidation(data);
      setPhase("preview");
    } catch (err: any) {
      setError(err.message ?? "Error desconocido.");
      setPhase("idle");
    }
  };

  // �"?�"? Importar �"?�"?
  const handleImport = async () => {
    if (!file || !validation) return;
    setPhase("importing");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/productos/import?action=process", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Error al importar."); setPhase("preview"); return; }
      setResult(data);
      setPhase("done");
    } catch (err: any) {
      setError(err.message ?? "Error desconocido.");
      setPhase("preview");
    }
  };

  const reset = () => {
    setPhase("idle");
    setFile(null);
    setValidation(null);
    setResult(null);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 md:px-10 py-10 max-w-5xl mx-auto space-y-10">
      {/* HEADER */}
      <div>
        <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-[0.3em]">Importación Masiva</p>
        <h1 className="text-3xl font-black tracking-tighter mt-1">Importar Productos <span className="text-[#7CB9E8]">por CSV</span></h1>
        <p className="text-white/30 text-sm font-bold mt-2">Cargá hasta 500 productos de una sola vez desde una planilla.</p>
      </div>

      {/* PASO 1: Descargar template */}
      <section className="bg-slate-900/60 border border-white/5 rounded-[2rem] p-8 flex flex-col sm:flex-row justify-between items-center gap-6">
        <div>
          <p className="font-black text-white text-base">Paso 1 �?" Descargá la plantilla oficial</p>
          <p className="text-white/40 text-[11px] mt-1 font-bold">Completá la planilla con tus productos y subila aquí. No cambies los nombres de las columnas.</p>
        </div>
        <button
          onClick={handleDownloadTemplate}
          className="shrink-0 flex items-center gap-2 bg-white text-[#00275B] font-black text-[10px] px-6 py-3 rounded-xl transition-all hover:bg-[#7CB9E8] uppercase tracking-widest shadow-lg"
        >
          �? Descargar Plantilla CSV
        </button>
      </section>

      {/* PASO 2: Upload */}
      {phase !== "done" && (
        <section className="bg-slate-900/60 border border-white/5 rounded-[2rem] p-8 space-y-6">
          <p className="font-black text-white text-base">Paso 2 �?" Subí tu archivo CSV</p>

          <div
            onDrop={handleDrop}
            onDragOver={e => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-[1.5rem] p-12 text-center cursor-pointer transition-all ${
              file ? "border-[#7CB9E8] bg-[#7CB9E8]/5" : "border-white/10 hover:border-[#7CB9E8]/50 hover:bg-white/5"
            }`}
          >
            <p className="text-4xl mb-3">{file ? "📄" : "📁"}</p>
            <p className="font-black text-white/60 text-sm">
              {file ? file.name : "Arrastrá tu CSV aquí o hacé click para seleccionar"}
            </p>
            {file && (
              <p className="text-[10px] text-emerald-400 font-black mt-2 uppercase tracking-widest">
                ño" Archivo seleccionado · {(file.size / 1024).toFixed(1)} KB
              </p>
            )}
            <p className="text-[9px] text-white/25 font-black uppercase tracking-wider mt-3">Solo .csv · Máx 5 MB · Máx 500 filas</p>
          </div>
          <input ref={fileRef} type="file" accept=".csv" onChange={handleFileChange} className="hidden" />

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-xl p-4 text-[11px] font-black uppercase tracking-wider">
              �s� {error}
            </div>
          )}

          {file && phase === "idle" && (
            <button
              onClick={handleValidate}
              className="w-full bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] py-4 rounded-xl transition-all shadow-lg uppercase tracking-widest"
            >
              Validar Archivo �?'
            </button>
          )}

          {phase === "validating" && (
            <div className="text-center py-4">
              <p className="text-[#7CB9E8] font-black uppercase tracking-widest text-[11px] animate-pulse">Validando filas...</p>
            </div>
          )}
        </section>
      )}

      {/* PASO 3: Resultado de validación */}
      {(phase === "preview" || phase === "importing") && validation && (
        <section className="bg-slate-900/60 border border-white/5 rounded-[2rem] p-8 space-y-8 animate-in fade-in duration-500">
          <div className="flex flex-wrap gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-6 py-4 text-center">
              <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Válidos</p>
              <p className="text-3xl font-black text-emerald-300">{validation.validCount}</p>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl px-6 py-4 text-center">
              <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest">Con Errores</p>
              <p className="text-3xl font-black text-rose-300">{validation.totalRows - validation.validCount}</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center">
              <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Total Filas</p>
              <p className="text-3xl font-black text-white">{validation.totalRows}</p>
            </div>
          </div>

          {/* Errores */}
          {validation.errors.length > 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest">Errores encontrados:</p>
              <div className="overflow-x-auto rounded-xl border border-rose-500/20">
                <table className="w-full text-left text-[10px]">
                  <thead>
                    <tr className="bg-rose-500/10 text-rose-400 font-black uppercase tracking-widest">
                      <th className="px-4 py-3">Fila</th>
                      <th className="px-4 py-3">Campo</th>
                      <th className="px-4 py-3">Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-500/10">
                    {validation.errors.slice(0, 20).map((e, i) => (
                      <tr key={i} className="text-rose-300">
                        <td className="px-4 py-2 font-black">{e.row}</td>
                        <td className="px-4 py-2 font-bold">{e.field}</td>
                        <td className="px-4 py-2">{e.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {validation.errors.length > 20 && (
                  <p className="text-center text-[9px] text-rose-400/50 font-black uppercase py-2">
                    ...y {validation.errors.length - 20} errores más.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Preview productos válidos */}
          {validation.preview.length > 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Preview (primeros {validation.preview.length} productos válidos):</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {validation.preview.map((p, i) => (
                  <div key={i} className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <p className="font-black text-white text-sm leading-tight">{p.name}</p>
                    <p className="text-[10px] text-white/40 font-bold mt-0.5">{p.brand}</p>
                    <div className="flex justify-between mt-2">
                      <span className="text-[#7CB9E8] font-black text-sm">${Number(p.price).toLocaleString("es-AR")}</span>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${p.stock > 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                        {p.stock} en stock
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {validation.validCount > 0 && (
            <div className="flex gap-4">
              <button
                onClick={handleImport}
                disabled={phase === "importing"}
                className="flex-1 bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] py-4 rounded-xl transition-all shadow-lg uppercase tracking-widest disabled:opacity-50"
              >
                {phase === "importing" ? "Importando..." : `Importar ${validation.validCount} Productos �?'`}
              </button>
              <button
                onClick={reset}
                className="px-6 bg-white/5 text-white/50 font-black text-[10px] rounded-xl border border-white/10 hover:bg-white/10 uppercase tracking-wider transition-all"
              >
                Cancelar
              </button>
            </div>
          )}
        </section>
      )}

      {/* RESULTADO FINAL */}
      {phase === "done" && result && (
        <section className="bg-slate-900/60 border border-emerald-500/20 rounded-[2rem] p-10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-500">
          <p className="text-5xl">{result.failed === 0 ? "�YZ?" : "�s�️"}</p>
          <h2 className="text-2xl font-black text-white">
            {result.failed === 0 ? "Importación exitosa" : "Importación completada con errores"}
          </h2>
          <div className="flex justify-center gap-8">
            <div>
              <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Creados</p>
              <p className="text-4xl font-black text-emerald-300">{result.created}</p>
            </div>
            {result.failed > 0 && (
              <div>
                <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest">Con Error</p>
                <p className="text-4xl font-black text-rose-300">{result.failed}</p>
              </div>
            )}
          </div>
          <div className="flex justify-center gap-4">
            <button
              onClick={reset}
              className="bg-white/10 hover:bg-white/20 text-white font-black text-[10px] px-6 py-3 rounded-xl uppercase tracking-widest transition-all"
            >
              Volver a Importar
            </button>
            {onDone && (
              <button
                onClick={onDone}
                className="bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-[10px] px-6 py-3 rounded-xl uppercase tracking-widest transition-all shadow-lg"
              >
                Ver mis Productos
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

