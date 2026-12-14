import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { packCristalBundle } from '../sintergia.packer';
import { ComicRecipeConfig, ParsedQOmegaRecipe } from '../engine/types';

interface QOmegaEditorPanelProps {
  qomegaScript: string;
  onChangeScript: (next: string) => void;
  onResetRecipe: () => void;
  activePreset: ComicRecipeConfig;
  parsed: ParsedQOmegaRecipe;
}

export const QOmegaEditorPanel: React.FC<QOmegaEditorPanelProps> = ({
  qomegaScript,
  onChangeScript,
  onResetRecipe,
  activePreset,
  parsed,
}) => {
  const previewBundle = useMemo(() => {
    const previewFrames = Math.min(60, Math.max(1, parsed.framesTotales));
    return packCristalBundle({
      qomegaScript,
      slug: activePreset.slug,
      overrideFramesTotales: previewFrames,
    });
  }, [activePreset.slug, parsed.framesTotales, qomegaScript]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Editor de guion .qomega */}
      <div className="cristal-panel flex flex-col rounded-xl p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-semibold text-white">Editor de Guion .qomega</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {parsed.cues.length} cues activos · {parsed.width}×{parsed.height} · {parsed.fps} fps
            </p>
          </div>
          <button
            type="button"
            onClick={onResetRecipe}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar receta
          </button>
        </div>

        <textarea
          value={qomegaScript}
          onChange={(e) => onChangeScript(e.target.value)}
          spellCheck={false}
          aria-label="Editor de código .qomega"
          className="mt-4 min-h-[360px] w-full flex-1 resize-y rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-amber-400 focus:outline-none"
        />

        <div className="mt-3 flex items-start gap-2 text-xs">
          {parsed.valid ? (
            <>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-emerald-300">
                Guion sintácticamente íntegro. Fingerprint{' '}
                <span className="font-mono">{previewBundle.manifest.guion.fingerprint}</span>
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="space-y-1 text-rose-300">
                {parsed.errors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Inspector de Manifest y Ledger Merkle */}
      <div className="cristal-panel flex flex-col gap-4 rounded-xl p-5 lg:col-span-5">
        <div>
          <h3 className="text-sm font-semibold text-white">Vista previa de manifest.json</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Esquema cristal-v1 con raíz Merkle y verificación SMT acoplada.
          </p>
        </div>

        <pre className="max-h-64 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-300">
          {JSON.stringify(previewBundle.manifest, null, 2)}
        </pre>

        <div>
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-semibold text-white">ledger.json (muestra)</h3>
            <span className="font-mono text-sky-300 tabular-nums">
              {parsed.framesTotales} cuadros configurados
            </span>
          </div>
          <div className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
            <div className="mb-2 text-slate-400">
              merkleRoot: <span className="text-amber-300">{previewBundle.merkleRoot}</span>
            </div>
            {previewBundle.ledger.frames.slice(0, 8).map((f) => (
              <div key={f.index} className="flex justify-between gap-2 border-t border-slate-900 py-1 tabular-nums">
                <span className="text-slate-400">
                  #{String(f.index).padStart(3, '0')} · {f.cueId}
                </span>
                <span className="truncate text-slate-200">{f.sha256.slice(0, 24)}...</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
