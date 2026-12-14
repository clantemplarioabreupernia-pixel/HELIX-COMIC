import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Recipe, validateStructure } from '../comic.schema';
import { recipeToQOmega } from '../engine/qomegaParser';

interface RecipeCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipe: Recipe;
  onApplyRecipe: (next: Recipe) => void;
}

export const RecipeCodeModal: React.FC<RecipeCodeModalProps> = ({
  isOpen,
  onClose,
  recipe,
  onApplyRecipe,
}) => {
  const [tab, setTab] = useState<'json' | 'qomega'>('json');
  const [jsonText, setJsonText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setJsonText(JSON.stringify(recipe, null, 2));
      setParseError(null);
    }
  }, [isOpen, recipe]);

  if (!isOpen) return null;

  const qomegaPreview = recipeToQOmega(recipe);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-code-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="cristal-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 id="recipe-code-title" className="text-base font-semibold text-white">
              Código de Receta
            </h2>
            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('json')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  tab === 'json' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Recipe JSON
              </button>
              <button
                type="button"
                onClick={() => setTab('qomega')}
                className={`rounded-md px-3 py-1 transition-colors ${
                  tab === 'qomega' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Guion .qomega
              </button>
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

        <div className="flex-1 overflow-y-auto p-6">
          {parseError && (
            <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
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
              {qomegaPreview}
            </pre>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-800 bg-slate-900/50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancelar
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
  );
};
