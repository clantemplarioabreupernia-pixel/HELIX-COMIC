import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
  Volume2,
} from 'lucide-react';
import { extractZipArchive } from '../utils/zipBuilder';
import { sha256Hex, computeMerkleRootHex } from '../engine/deterministicHash';
import { CristalLedger, CristalManifest } from '../engine/types';

interface CristalMediaLoaderProps {
  externalBlob?: { blob: Blob; filename: string } | null;
}

interface UnpackedCristalView {
  filename: string;
  byteLength: number;
  sha256: string;
  manifest: CristalManifest | null;
  ledger: CristalLedger | null;
  merkleVerified: boolean;
  smtSalida: string;
  smt2: string;
  guionQomega: string;
  guionHlx: string;
  galdrJson: string;
  audioUrl: string | null;
  imageUrl: string | null;
  entries: Array<{ name: string; bytes: number }>;
}

export const CristalMediaLoader: React.FC<CristalMediaLoaderProps> = ({ externalBlob }) => {
  const [unpacked, setUnpacked] = useState<UnpackedCristalView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeFileTab, setActiveFileTab] = useState<
    'manifest' | 'hlx' | 'galdr' | 'ledger' | 'smt2' | 'qomega'
  >('manifest');
  const activeAudioUrlRef = useRef<string | null>(null);
  const activeImageUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeAudioUrlRef.current) {
        URL.revokeObjectURL(activeAudioUrlRef.current);
        activeAudioUrlRef.current = null;
      }
      if (activeImageUrlRef.current) {
        URL.revokeObjectURL(activeImageUrlRef.current);
        activeImageUrlRef.current = null;
      }
    };
  }, []);

  const inspectBlob = async (blob: Blob, filename: string) => {
    setError(null);
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const archiveSha = sha256Hex(buf);
      const files = await extractZipArchive(buf);
      const decoder = new TextDecoder();

      const manifestRaw = files['manifest.json'] ? decoder.decode(files['manifest.json']) : '';
      const ledgerRaw = files['ledger.json'] ? decoder.decode(files['ledger.json']) : '';
      const smt2 = files['verificacion.smt2'] ? decoder.decode(files['verificacion.smt2']) : '';
      const smtSalida = files['verificacion.salida']
        ? decoder.decode(files['verificacion.salida']).trim()
        : 'desconocido';
      const guionQomega = files['guion.qomega'] ? decoder.decode(files['guion.qomega']) : '';
      const guionHlx = files['guion.hlx'] ? decoder.decode(files['guion.hlx']) : '';
      const galdrJson = files['receta.galdr.json'] ? decoder.decode(files['receta.galdr.json']) : '';

      const manifest = manifestRaw ? (JSON.parse(manifestRaw) as CristalManifest) : null;
      const ledger = ledgerRaw ? (JSON.parse(ledgerRaw) as CristalLedger) : null;

      let merkleVerified = false;
      if (ledger && Array.isArray(ledger.frames) && ledger.frames.length > 0) {
        const computedRoot = computeMerkleRootHex(ledger.frames.map((f) => f.sha256));
        merkleVerified =
          computedRoot === ledger.merkleRoot &&
          (!manifest?.merkleRoot || computedRoot === manifest.merkleRoot);
      }

      if (activeAudioUrlRef.current) {
        URL.revokeObjectURL(activeAudioUrlRef.current);
        activeAudioUrlRef.current = null;
      }
      if (activeImageUrlRef.current) {
        URL.revokeObjectURL(activeImageUrlRef.current);
        activeImageUrlRef.current = null;
      }

      let audioUrl: string | null = null;
      const audioBytes = files['audio.wav'];
      if (audioBytes && audioBytes.length > 44) {
        const safeAudio = new Uint8Array(audioBytes);
        audioUrl = URL.createObjectURL(new Blob([safeAudio], { type: 'audio/wav' }));
        activeAudioUrlRef.current = audioUrl;
      }

      let imageUrl: string | null = null;
      const imageBytes = files['portada.svg'];
      if (imageBytes && imageBytes.length > 0) {
        const safeImg = new Uint8Array(imageBytes);
        imageUrl = URL.createObjectURL(new Blob([safeImg], { type: 'image/svg+xml' }));
        activeImageUrlRef.current = imageUrl;
      }

      setUnpacked({
        filename,
        byteLength: buf.length,
        sha256: archiveSha,
        manifest,
        ledger,
        merkleVerified,
        smtSalida,
        smt2,
        guionQomega,
        guionHlx,
        galdrJson,
        audioUrl,
        imageUrl,
        entries: Object.entries(files).map(([name, data]) => ({
          name,
          bytes: data.length,
        })),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo inspeccionar el archivo .cristal.');
    }
  };

  useEffect(() => {
    if (externalBlob) {
      void inspectBlob(externalBlob.blob, externalBlob.filename);
    }
  }, [externalBlob]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void inspectBlob(file, file.name);
  };

  return (
    <div className="space-y-6">
      {/* Cargador de archivo .cristal */}
      <div className="cristal-panel flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 p-8 text-center">
        <FileArchive className="h-9 w-9 text-amber-400" />
        <h2 className="mt-3 font-display text-lg font-semibold text-white">
          Visor y Verificador Criptográfico .cristal
        </h2>
        <p className="mt-1 max-w-lg text-xs text-slate-400">
          Carga cualquier paquete <span className="font-mono text-slate-300">.cristal</span>{' '}
          generado por Sintergia para descomprimir su manifiesto, escuchar la síntesis estéreo{' '}
          <span className="font-mono text-slate-300">audio.wav</span>, comprobar su raíz Merkle y
          auditar su prueba SMT-LIBv2.
        </p>

        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300">
          <Upload className="h-3.5 w-3.5" />
          Seleccionar archivo .cristal
          <input
            type="file"
            accept=".cristal,.zip,application/octet-stream"
            onChange={handleFileInput}
            className="hidden"
          />
        </label>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {unpacked && (
        <div className="space-y-5">
          {/* Resumen de integridad */}
          <div className="cristal-panel rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                {unpacked.merkleVerified ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                )}
                <div>
                  <div className="text-sm font-semibold text-white">{unpacked.filename}</div>
                  <div className="font-mono text-xs text-slate-400 tabular-nums">
                    {unpacked.byteLength.toLocaleString()} B · {unpacked.entries.length} archivos ·
                    SMT {unpacked.smtSalida.toUpperCase()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-medium">
                <ShieldCheck
                  className={`h-4 w-4 ${unpacked.merkleVerified ? 'text-emerald-400' : 'text-amber-400'}`}
                />
                <span className={unpacked.merkleVerified ? 'text-emerald-300' : 'text-amber-200'}>
                  {unpacked.merkleVerified
                    ? 'Raíz Merkle verificada bit a bit'
                    : 'Advertencia de Merkle'}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 font-mono text-xs">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <span className="text-slate-400">sha256 físico:</span>
                <span className="break-all text-emerald-300">{unpacked.sha256}</span>
              </div>
              {unpacked.manifest?.merkleRoot && (
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-slate-400">merkleRoot:</span>
                  <span className="break-all text-sky-300">{unpacked.manifest.merkleRoot}</span>
                </div>
              )}
              {unpacked.manifest?.psiUnified && (
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-slate-400">ecuación Ψ_HELIX:</span>
                  <span className="text-amber-300 tabular-nums">
                    {unpacked.manifest.psiUnified.equation} · R₃₃={unpacked.manifest.psiUnified.sequentialR33Q16} (
                    {unpacked.manifest.psiUnified.sequentialR33Decimal}) · p₀=
                    {unpacked.manifest.psiUnified.dominantPrimeStart} · λ₀=
                    {unpacked.manifest.psiUnified.wavelengthNmStart} nm ·{' '}
                    {unpacked.manifest.psiUnified.freq432HzStart.toFixed(1)} Hz
                  </span>
                </div>
              )}
            </div>

            {unpacked.imageUrl && (
              <div className="cristal-panel-inset mt-4 overflow-hidden rounded-lg">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-medium text-white">
                    <ImageIcon className="h-4 w-4 text-sky-400" />
                    Imagen Espectral Empaquetada (portada.svg)
                  </div>
                  <a
                    href={unpacked.imageUrl}
                    download={`${unpacked.filename.replace(/\.cristal$/i, '')}-portada.svg`}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:border-amber-400"
                  >
                    <Download className="h-3 w-3" />
                    Descargar portada (.svg)
                  </a>
                </div>
                <img
                  src={unpacked.imageUrl}
                  alt={`Portada espectral de ${unpacked.filename}`}
                  className="aspect-video w-full bg-[#060913] object-cover"
                />
              </div>
            )}

            {unpacked.audioUrl && (
              <div className="cristal-panel-inset mt-4 flex flex-col gap-3 rounded-lg p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5 text-xs">
                  <Volume2 className="h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <div className="font-medium text-white">
                      Síntesis determinista audio.wav (432 Hz + Formantes F₁/F₂)
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                      PCM 16-bit estéreo · {unpacked.manifest?.psiUnified?.sampleRateHz ?? 22050} Hz
                    </div>
                  </div>
                </div>
                <audio
                  controls
                  src={unpacked.audioUrl}
                  className="h-9 w-full max-w-sm accent-amber-400"
                />
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-8">
              {unpacked.entries.map((e) => (
                <div key={e.name} className="cristal-panel-inset rounded-lg p-2.5 font-mono text-xs">
                  <div className="truncate text-slate-200">{e.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                    {e.bytes.toLocaleString()} B
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Explorador de contenido interno */}
          <div className="cristal-panel rounded-xl p-5">
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3 text-xs">
              {(
                [
                  ['manifest', 'manifest.json'],
                  ['hlx', 'guion.hlx'],
                  ['galdr', 'receta.galdr.json'],
                  ['ledger', `ledger.json (${unpacked.ledger?.totalFrames ?? 0} frames)`],
                  ['smt2', 'verificacion.smt2'],
                  ['qomega', 'guion.qomega'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveFileTab(id)}
                  className={`rounded-lg px-3 py-1.5 font-mono transition-colors ${
                    activeFileTab === id
                      ? 'bg-slate-800 font-semibold text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <pre className="mt-4 max-h-80 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-300">
              {activeFileTab === 'manifest' && JSON.stringify(unpacked.manifest, null, 2)}
              {activeFileTab === 'hlx' && (unpacked.guionHlx || '# Sin guion.hlx en paquete heredado')}
              {activeFileTab === 'galdr' && (unpacked.galdrJson || '{}')}
              {activeFileTab === 'ledger' &&
                JSON.stringify(
                  unpacked.ledger
                    ? {
                        totalFrames: unpacked.ledger.totalFrames,
                        merkleRoot: unpacked.ledger.merkleRoot,
                        selloResonancia: unpacked.ledger.selloResonancia,
                        sequentialR33Q16: unpacked.ledger.sequentialR33Q16,
                        sampleFrames: unpacked.ledger.frames.slice(0, 12),
                      }
                    : null,
                  null,
                  2,
                )}
              {activeFileTab === 'smt2' && unpacked.smt2}
              {activeFileTab === 'qomega' && unpacked.guionQomega}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
