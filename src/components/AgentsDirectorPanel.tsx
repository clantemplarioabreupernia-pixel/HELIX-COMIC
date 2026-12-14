import React, { useState } from 'react';
import { Compass, Cpu, ShieldCheck } from 'lucide-react';
import { Recipe } from '../comic.schema';
import { computeRecipeFingerprint } from '../engine/deterministic';

interface AgentsDirectorPanelProps {
  recipe: Recipe;
  onUpdateRecipe: (next: Recipe) => void;
  onOpenZ3Modal: () => void;
}

export const AgentsDirectorPanel: React.FC<AgentsDirectorPanelProps> = ({
  recipe,
  onUpdateRecipe,
  onOpenZ3Modal,
}) => {
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);

  const runOmega1ClimaxTune = () => {
    const updatedBeats = recipe.vibration.beats.map((b) =>
      b.act === 2 && b.tension >= 0.7 ? { ...b, tension: 0.96 } : b,
    );
    const next: Recipe = {
      ...recipe,
      vibration: { ...recipe.vibration, beats: updatedBeats },
    };
    onUpdateRecipe(next);
    setLastActionNote('OMEGA-1 calibró la curva de clímax del Acto 2 a 0.96.');
  };

  const runArquitectoCauchyBoost = () => {
    const updatedLayers = recipe.dimensioning.layers.map((l, idx) =>
      idx % 2 === 1 ? { ...l, physics: 'viscoelastic' as const, material: 'cauchy-glass' as const } : l,
    );
    const next: Recipe = {
      ...recipe,
      dimensioning: { ...recipe.dimensioning, layers: updatedLayers },
      adn: { ...recipe.adn, cauchy: true },
    };
    onUpdateRecipe(next);
    setLastActionNote('El Arquitecto elevó capas impares a dispersión Cauchy viscoelástica.');
  };

  const runProtocoloL2Seal = () => {
    const fp = computeRecipeFingerprint(recipe);
    const next: Recipe = {
      ...recipe,
      unity: {
        ...recipe.unity,
        fingerprint: fp,
      },
    };
    onUpdateRecipe(next);
    setLastActionNote(`Protocolo L2 selló fingerprint ${fp.slice(0, 22)}...`);
    onOpenZ3Modal();
  };

  return (
    <div className="cristal-panel rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Tres Directores de Escena</h3>
          <p className="text-xs text-slate-400">
            Ajustes deterministas sobre ritmo, óptica 2.5D y verificación formal
          </p>
        </div>
        {lastActionNote && (
          <span className="font-mono text-xs text-emerald-300">{lastActionNote}</span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* OMEGA-1 */}
        <div className="cristal-panel-inset flex flex-col justify-between rounded-lg p-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
              <Compass className="h-4 w-4" />
              <span>OMEGA-1 · Narrativa</span>
            </div>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
              {recipe.agents.omega1.systemInstruction}
            </p>
          </div>
          <button
            type="button"
            onClick={runOmega1ClimaxTune}
            className="mt-4 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
          >
            Calibrar clímax Acto 2
          </button>
        </div>

        {/* El Arquitecto */}
        <div className="cristal-panel-inset flex flex-col justify-between rounded-lg p-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
              <Cpu className="h-4 w-4" />
              <span>El Arquitecto · Óptica</span>
            </div>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
              {recipe.agents.arquitecto.systemInstruction}
            </p>
          </div>
          <button
            type="button"
            onClick={runArquitectoCauchyBoost}
            className="mt-4 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-400/20"
          >
            Reforzar cristal Cauchy
          </button>
        </div>

        {/* Protocolo L2 */}
        <div className="cristal-panel-inset flex flex-col justify-between rounded-lg p-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Protocolo L2 · Auditoría</span>
            </div>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
              {recipe.agents.protocoloL2.systemInstruction}
            </p>
          </div>
          <button
            type="button"
            onClick={runProtocoloL2Seal}
            className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-400/20"
          >
            Sellar SHA-256 y Auditar Z3
          </button>
        </div>
      </div>
    </div>
  );
};
