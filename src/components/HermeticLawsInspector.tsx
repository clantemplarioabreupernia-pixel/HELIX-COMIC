import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, ShieldCheck, Layers } from 'lucide-react';
import { Recipe, TensionCurve } from '../comic.schema';
import { ATLAS_MATERIA, verificarMaterialEnEstado } from '../atlas.materia';
import { Z3VerificationReport } from '../engine/deterministic';

interface HermeticLawsInspectorProps {
  recipe: Recipe;
  z3Report: Z3VerificationReport;
  onUpdateRecipe: (next: Recipe) => void;
  onOpenZ3Modal: () => void;
}

export const HermeticLawsInspector: React.FC<HermeticLawsInspectorProps> = ({
  recipe,
  z3Report,
  onUpdateRecipe,
  onOpenZ3Modal,
}) => {
  const materials = useMemo(() => Object.values(ATLAS_MATERIA), []);
  const [selectedMatId, setSelectedMatId] = useState<string>(materials[0]?.id ?? 'manto_runico_lana');
  const [inspectState, setInspectState] = useState<'reposo' | 'transición' | 'clímax'>('clímax');

  const selectedMat = ATLAS_MATERIA[selectedMatId] ?? materials[0];
  const matErrors = useMemo(
    () => (selectedMat ? verificarMaterialEnEstado(selectedMat, inspectState) : []),
    [selectedMat, inspectState],
  );

  const handleSeedChange = (seedVal: number) => {
    const safeSeed = Math.max(1, Math.round(seedVal) || 1);
    onUpdateRecipe({
      ...recipe,
      mentalism: { ...recipe.mentalism, seed: safeSeed },
      ambient: { ...recipe.ambient, seed: safeSeed },
    });
  };

  const handleCurveChange = (curve: TensionCurve) => {
    onUpdateRecipe({
      ...recipe,
      rhythm: { ...recipe.rhythm, tensionCurve: curve },
    });
  };

  const handleDissipationChange = (k: number) => {
    onUpdateRecipe({
      ...recipe,
      rhythm: { ...recipe.rhythm, dissipationK: Math.max(0.001, Math.min(0.1, k)) },
    });
  };

  const togglePolarity = (key: string) => {
    onUpdateRecipe({
      ...recipe,
      polarity: {
        states: {
          ...recipe.polarity.states,
          [key]: !recipe.polarity.states[key],
        },
      },
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Columna izquierda: Las 8 Leyes Herméticas del Recipe */}
      <div className="space-y-4 lg:col-span-7">
        <div className="cristal-panel rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Contrato de las 8 Leyes Herméticas
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Receta <span className="font-mono text-slate-200">{recipe.id}</span> · Universo{' '}
                {recipe.universo}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenZ3Modal}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                z3Report.valid
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                  : 'border-rose-500/40 bg-rose-950/30 text-rose-300 hover:bg-rose-950/50'
              }`}
            >
              {z3Report.valid ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              Z3 {z3Report.status}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* 1. Mentalismo */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-amber-400">1. Mentalismo</div>
              <p className="mt-1 text-xs text-slate-400">Semilla xorshift32 determinante</p>
              <input
                type="number"
                value={recipe.mentalism.seed}
                onChange={(e) => handleSeedChange(Number(e.target.value))}
                className="mt-2 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            {/* 2. Correspondencia */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-sky-400">2. Correspondencia</div>
              <p className="mt-1 text-xs text-slate-400">
                Dominio lerp [{recipe.correspondence.lerpDomain.join(', ')}]
              </p>
              <div className="mt-2 font-mono text-xs text-slate-300">
                {recipe.correspondence.ensures.slice(0, 2).join(' · ')}
              </div>
            </div>

            {/* 3. Vibración */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-amber-400">3. Vibración</div>
              <div className="mt-1.5 font-mono text-xs tabular-nums text-slate-200">
                {(recipe.vibration.durationMs / 1000).toFixed(0)} s · {recipe.vibration.fps} fps ·{' '}
                {recipe.vibration.beats.length} beats
              </div>
            </div>

            {/* 4. Polaridad */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-sky-400">4. Polaridad</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(recipe.polarity.states).map(([k, val]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => togglePolarity(k)}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                      val
                        ? 'border-sky-500/40 bg-sky-950/40 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-500'
                    }`}
                  >
                    {k}: {val ? '1' : '0'}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Ritmo */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-amber-400">5. Ritmo (exp(-2*k*t))</div>
              <div className="mt-2 flex gap-2">
                <select
                  value={recipe.rhythm.tensionCurve}
                  onChange={(e) => handleCurveChange(e.target.value as TensionCurve)}
                  className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                >
                  <option value="ease-in-out">ease-in-out</option>
                  <option value="sine">sine</option>
                  <option value="ease-out">ease-out</option>
                  <option value="ease-in">ease-in</option>
                  <option value="linear">linear</option>
                </select>
                <input
                  type="number"
                  step={0.005}
                  min={0.001}
                  max={0.1}
                  value={recipe.rhythm.dissipationK}
                  onChange={(e) => handleDissipationChange(Number(e.target.value))}
                  className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs tabular-nums text-slate-100"
                />
              </div>
            </div>

            {/* 6. Causa y Efecto */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-sky-400">6. Causa y Efecto</div>
              <div className="mt-1.5 font-mono text-xs tabular-nums text-slate-200">
                {recipe.causeEffect.tracks.length} pistas · {recipe.causeEffect.cues.length} cues
                deterministas
              </div>
            </div>

            {/* 7. Género (SoA Stride-7) */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-amber-400">7. Género (SoA Stride-7)</div>
              <div className="mt-1.5 font-mono text-xs tabular-nums text-slate-200">
                Float32Array · {recipe.gender.container.length.toLocaleString()} celdas × stride{' '}
                {recipe.gender.container.stride}
              </div>
            </div>

            {/* 8. Unidad */}
            <div className="cristal-panel-inset rounded-lg p-3.5">
              <div className="text-xs font-semibold text-sky-400">8. Unidad</div>
              <div className="mt-1.5 truncate font-mono text-xs text-slate-300">
                {recipe.unity.ledgerEntry} · {recipe.unity.snapshotAt.length} snapshots
              </div>
            </div>
          </div>
        </div>

        {/* Capas del Teatro Dimensional */}
        <div className="cristal-panel rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Layers className="h-4 w-4 text-sky-400" />
            <span>Dimensionamiento 2.5D ({recipe.dimensioning.layers.length} capas)</span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-3 font-medium">Capa</th>
                  <th className="py-2 pr-3 font-medium">Profundidad</th>
                  <th className="py-2 pr-3 font-medium">Física</th>
                  <th className="py-2 pr-3 font-medium">Óptica</th>
                  <th className="py-2 text-right font-medium">Triángulos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono text-slate-200">
                {recipe.dimensioning.layers.map((layer) => (
                  <tr key={layer.id}>
                    <td className="py-2 pr-3 text-slate-100">{layer.id}</td>
                    <td className="py-2 pr-3 tabular-nums">{layer.depth.toFixed(2)}</td>
                    <td className="py-2 pr-3 text-sky-300">{layer.physics}</td>
                    <td className="py-2 pr-3 text-amber-300">{layer.material}</td>
                    <td className="py-2 text-right tabular-nums">
                      {layer.triangleBudget.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Columna derecha: Atlas de Materia (15 Materiales) */}
      <div className="cristal-panel flex flex-col rounded-xl p-5 lg:col-span-5">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="font-display text-lg font-semibold text-white">
            Atlas de Materia ({materials.length} materiales)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Vocabulario físico, óptico (Cauchy) y narrativo para TejidoVivo
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {materials.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMatId(m.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                m.id === selectedMatId
                  ? 'border-amber-400/60 bg-amber-400/15 font-medium text-amber-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {m.nombre}
            </button>
          ))}
        </div>

        {selectedMat && (
          <div className="cristal-panel-inset mt-5 space-y-4 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">{selectedMat.nombre}</div>
                <div className="text-xs italic text-slate-400">«{selectedMat.claveMental}»</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="h-5 w-5 rounded border border-slate-700"
                  style={{
                    backgroundColor: `rgb(${selectedMat.colorBase.map((c) => Math.round(c * 255)).join(',')})`,
                  }}
                />
                <span
                  className="h-5 w-5 rounded border border-slate-700"
                  style={{
                    backgroundColor: `rgb(${selectedMat.colorSecundario.map((c) => Math.round(c * 255)).join(',')})`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
              <div className="rounded bg-slate-950/70 p-2">
                <span className="text-slate-500">Cohesión</span>{' '}
                <strong className="float-right text-slate-200">{selectedMat.cohesion.toFixed(2)}</strong>
              </div>
              <div className="rounded bg-slate-950/70 p-2">
                <span className="text-slate-500">Refracción</span>{' '}
                <strong className="float-right text-sky-300">{selectedMat.refraccion.toFixed(2)}</strong>
              </div>
              <div className="rounded bg-slate-950/70 p-2">
                <span className="text-slate-500">Respiración</span>{' '}
                <strong className="float-right text-slate-200">
                  {selectedMat.frecuenciaRespiracion.toFixed(2)} Hz
                </strong>
              </div>
              <div className="rounded bg-slate-950/70 p-2">
                <span className="text-slate-500">Clímax</span>{' '}
                <strong className="float-right text-amber-300">
                  {selectedMat.respuestaClimax.toFixed(2)}
                </strong>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
              <span className="text-slate-400">Validar en estado:</span>
              <div className="flex gap-1">
                {(['reposo', 'transición', 'clímax'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setInspectState(st)}
                    className={`rounded px-2 py-0.5 capitalize ${
                      inspectState === st
                        ? 'bg-sky-500/20 font-semibold text-sky-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <ShieldCheck
                className={`h-4 w-4 ${matErrors.length === 0 ? 'text-emerald-400' : 'text-amber-400'}`}
              />
              <span className={matErrors.length === 0 ? 'text-emerald-300' : 'text-amber-200'}>
                {matErrors.length === 0
                  ? `Invariantes físicas verificadas en ${inspectState}.`
                  : matErrors.join(' · ')}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
