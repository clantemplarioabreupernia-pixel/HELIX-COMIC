import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Eye, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { packCristalBundle } from '../sintergia.packer';
import { CristalArchiveEntryInfo, CristalManifest } from '../engine/types';

interface RenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipeTitle: string;
  initialFps: number;
  initialFramesTotales?: number;
  qomegaScript: string;
  slug: string;
  autoStart?: boolean;
  onOpenInViewer?: (blob: Blob, filename: string) => void;
}

interface RenderSummaryState {
  filename: string;
  sha256: string;
  run2Sha256: string;
  deterministic: boolean;
  merkleRoot: string;
  byteLength: number;
  manifest: CristalManifest;
  entries: CristalArchiveEntryInfo[];
  smtSalida: 'sat' | 'unsat' | 'unknown';
  downloadUrl?: string;
  localBytes?: Uint8Array;
}

export const RenderModal: React.FC<RenderModalProps> = ({
  isOpen,
  onClose,
  recipeTitle,
  initialFps,
  initialFramesTotales = 400,
  qomegaScript,
  slug,
  autoStart = true,
  onOpenInViewer,
}) => {
  const [fps, setFps] = useState<24 | 30 | 60>(
    initialFps === 24 || initialFps === 30 || initialFps === 60 ? initialFps : 60,
  );
  const [framesTotales, setFramesTotales] = useState<number>(initialFramesTotales);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RenderSummaryState | null>(null);

  // Evita disparos repetidos de autoStart (prevención de Maximum update depth exceeded)
  const autoStartedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      autoStartedRef.current = false;
    } else {
      setFps(initialFps === 24 || initialFps === 30 || initialFps === 60 ? initialFps : 60);
      setFramesTotales(initialFramesTotales);
    }
  }, [isOpen, initialFps, initialFramesTotales]);

  const executeRenderAndVerify = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qomegaScript,
          slug,
          fps,
          framesTotales,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setResult({
          filename: data.filename,
          sha256: data.sha256,
          run2Sha256: data.determinism?.run2Sha256 ?? data.sha256,
          deterministic: Boolean(data.determinism?.verified),
          merkleRoot: data.merkleRoot,
          byteLength: data.byteLength,
          manifest: data.manifest,
          entries: data.entries,
          smtSalida: data.smtSalida,
          downloadUrl: `/api/render/${encodeURIComponent(data.sessionId)}/download`,
        });
        return;
      }

      throw new Error('Servidor de empaquetado no disponible; usando empaquetador local.');
    } catch {
      try {
        const pack1 = packCristalBundle({
          qomegaScript,
          slug,
          overrideFps: fps,
          overrideFramesTotales: framesTotales,
        });
        const pack2 = packCristalBundle({
          qomegaScript,
          slug,
          overrideFps: fps,
          overrideFramesTotales: framesTotales,
        });
        setResult({
          filename: pack1.filename,
          sha256: pack1.sha256,
          run2Sha256: pack2.sha256,
          deterministic: pack1.sha256 === pack2.sha256,
          merkleRoot: pack1.merkleRoot,
          byteLength: pack1.bytes.length,
          manifest: pack1.manifest,
          entries: pack1.entries,
          smtSalida: pack1.smtSalida,
          localBytes: pack1.bytes,
        });
      } catch (localErr) {
        setError(
          localErr instanceof Error ? localErr.message : 'No se pudo generar el paquete .cristal.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [fps, framesTotales, qomegaScript, slug]);

  useEffect(() => {
    if (isOpen && autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void executeRenderAndVerify();
    }
  }, [isOpen, autoStart, executeRenderAndVerify]);

  const handleOpenViewer = async () => {
    if (!result || !onOpenInViewer) return;
    if (result.localBytes) {
      const safeBytes = new Uint8Array(result.localBytes);
      onOpenInViewer(new Blob([safeBytes], { type: 'application/octet-stream' }), result.filename);
      onClose();
      return;
    }
    if (result.downloadUrl) {
      const resp = await fetch(result.downloadUrl);
      if (resp.ok) {
        const blob = await resp.blob();
        onOpenInViewer(blob, result.filename);
        onClose();
      }
    }
  };

  const handleDownload = () => {
    if (!result) return;
    if (result.downloadUrl) {
      const a = document.createElement('a');
      a.href = result.downloadUrl;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    if (result.localBytes) {
      const safeBytes = new Uint8Array(result.localBytes);
      const blob = new Blob([safeBytes], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  if (!isOpen) return null;

  const totalUncompressed = result
    ? result.entries.reduce((acc, e) => acc + e.size, 0)
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="render-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="cristal-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl shadow-2xl">
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 id="render-modal-title" className="text-base font-semibold text-white">
              Empaquetador Determinista .cristal
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {recipeTitle} · Generador Sintergia cristal-v1
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Parámetros de empaquetado */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cristal-fps" className="block text-xs font-medium text-slate-300">
                Cadencia (FPS)
              </label>
              <select
                id="cristal-fps"
                value={fps}
                onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                <option value={24}>24 fps</option>
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
              </select>
            </div>

            <div>
              <label htmlFor="cristal-frames" className="block text-xs font-medium text-slate-300">
                Cuadros en Ledger
              </label>
              <input
                id="cristal-frames"
                type="number"
                min={1}
                max={20000}
                value={framesTotales}
                onChange={(e) =>
                  setFramesTotales(Math.max(1, Math.min(20000, Number(e.target.value) || 1)))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => void executeRenderAndVerify()}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Recalcular H1/H2
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {loading && !result && (
            <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
              Calculando hashes de cuadros, raíz Merkle y doble prueba H1/H2...
            </div>
          )}

          {result && (
            <div className="space-y-5">
              {/* Verificación H1 / H2 */}
              <div className="cristal-panel-inset rounded-lg p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>
                      {result.deterministic ? 'DETERMINISTA (H1/H2 Verificado)' : 'DIVERGENCIA DETECTADA'}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {result.byteLength.toLocaleString()} B · SMT {result.smtSalida.toUpperCase()}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 font-mono text-xs text-slate-300">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                    <span className="text-slate-400">sha256 (corrida 1):</span>
                    <span className="break-all text-emerald-300">{result.sha256}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                    <span className="text-slate-400">sha256 (corrida 2):</span>
                    <span className="break-all text-emerald-300">{result.run2Sha256}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                    <span className="text-slate-400">merkleRoot:</span>
                    <span className="break-all text-sky-300">{result.merkleRoot}</span>
                  </div>
                </div>
              </div>

              {/* Contenido H3: Tabla de archivos del paquete */}
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-slate-300">
                  Contenido del archivo {result.filename}
                </h3>
                <div className="mt-2 overflow-hidden rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/90 text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">Archivo</th>
                        <th className="px-3 py-2 font-medium">Fecha</th>
                        <th className="px-3 py-2 text-right font-medium">Tamaño</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 font-mono text-slate-200">
                      {result.entries.map((entry) => (
                        <tr key={entry.name} className="hover:bg-slate-900/40">
                          <td className="px-3 py-2">{entry.name}</td>
                          <td className="px-3 py-2 text-slate-400 tabular-nums">{entry.date}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {entry.size.toLocaleString()} B
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-900/50 font-semibold text-slate-100">
                        <td className="px-3 py-2" colSpan={2}>
                          Total sin comprimir ({result.entries.length} archivos)
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {totalUncompressed.toLocaleString()} B
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Vista previa manifest.json */}
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-slate-300">
                  manifest.json (cristal-v1)
                </h3>
                <pre className="mt-2 max-h-52 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-300">
                  {JSON.stringify(result.manifest, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Pie de modal */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/50 px-6 py-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>Timestamp fijo 2024-01-01T00:00:00.000Z para paridad bit a bit</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onOpenInViewer && (
              <button
                type="button"
                onClick={() => void handleOpenViewer()}
                disabled={!result || loading}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                Abrir en Visor
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!result || loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar .cristal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
