import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, X } from 'lucide-react';
import { Recipe, validateStructure } from '../comic.schema';
import { buildHelixScriptForRecipe, recipeToGaldrJson } from '../engine/helixGaldrExporter';
import { recipeToQOmega } from '../engine/qomegaParser';

interface RecipeCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipe: Recipe;
  onApplyRecipe: (next: Recipe) => void;
}

type CodeTab = 'hlx' | 'galdr' | 'json' | 'qomega';

export const RecipeCodeModal: React.FC<RecipeCodeModalProps> = ({
  isOpen,
  onClose,
  recipe,
  onApplyRecipe,
}) => {
  const [tab, setTab] = useState<CodeTab>('hlx');
  const [jsonText, setJsonText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setJsonText(JSON.stringify(recipe, null, 2));
      setParseError(null);
    }
  }, [isOpen, recipe]);

  const hlxBundle = useMemo(() => buildHelixScriptForRecipe(recipe), [recipe]);
  const galdrJsonPreview = useMemo(() => recipeToGaldrJson(recipe), [recipe]);
  const qomegaPreview = useMemo(() => recipeToQOmega(recipe), [recipe]);

  if (!isOpen) return null;

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!validateStructure(parsed)) {
        setParseError('El JSON no cumple el contrato estructural de las 8 Leyes (Recipe v1).');
        return;
      }
      onApplyRecipe(parsed);
      setParseError(null);
      onClose();
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'JSON inválido.');
    }
  };

  const handleDownloadActive = () => {
    let content = hlxBundle.script;
    let ext = 'hlx';
    let mime = 'text/plain;charset=utf-8';
    if (tab === 'galdr') {
      content = galdrJsonPreview;
      ext = 'galdr.json';
      mime = 'application/json;charset=utf-8';
    } else if (tab === 'json') {
      content = jsonText;
      ext = 'recipe.json';
      mime = 'application/json;charset=utf-8';
    } else if (tab === 'qomega') {
      content = qomegaPreview;
      ext = 'qomega';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recipe.id}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-code-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="cristal-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 id="recipe-code-title" className="text-base font-semibold text-white">
              Código HELIX & Receta GALDR TV
            </h2>
            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              {(
                [
                  ['hlx', 'Programa .hlx'],
                  ['galdr', 'Receta .galdr.json'],
                  ['qomega', 'Guion .qomega'],
                  ['json', 'Contrato JSON'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`whitespace-nowrap rounded-md px-3 py-1 transition-colors ${
                    tab === id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {tab === 'hlx' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Compilador HELIX-V2 · {hlxBundle.instructionCount} instrucciones · Estado{' '}
                <strong className="text-emerald-300">{hlxBundle.status}</strong> ({hlxBundle.smtStatus})
              </span>
              <span className="font-mono tabular-nums">Pauli-SoA 28 B/celda · P₃₃ · Q16.16</span>
            </div>
          )}
          {tab === 'galdr' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Receta paramétrica vectorial GALDR TV (.galdr.json) · Zero-Cloud</span>
              <span className="font-mono tabular-nums">
                {(new TextEncoder().encode(galdrJsonPreview).length / 1024).toFixed(2)} KB
              </span>
            </div>
          )}

          {parseError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
              {parseError}
            </div>
          )}

          {tab === 'json' ? (
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
              rows={20}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200 focus:border-amber-400 focus:outline-none"
            />
          ) : (
            <pre className="max-h-[55vh] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-200">
              {tab === 'hlx'
                ? hlxBundle.script
                : tab === 'galdr'
                  ? galdrJsonPreview
                  : qomegaPreview}
            </pre>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/50 px-6 py-4">
          <button
            type="button"
            onClick={handleDownloadActive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Descargar .{tab === 'galdr' ? 'galdr.json' : tab === 'json' ? 'recipe.json' : tab}
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cerrar
            </button>
            {tab === 'json' && (
              <button
                type="button"
                onClick={handleApplyJson}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Check className="h-3.5 w-3.5" />
                Aplicar Recipe
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
