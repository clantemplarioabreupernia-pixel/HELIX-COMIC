import React, { useMemo, useState } from 'react';
import { Atom, Layers, Play, Pause, ShieldCheck, Sparkles, Volume2, Waves } from 'lucide-react';
import { PRIMITIVE_TOKENS, PrimitiveToken } from '../data/runes';
import {
  computeSequential33FusionChain,
  PsiHelixFrameState,
} from '../engine/psiHelixMaster';

interface PsiHelixUnifiedViewProps {
  psiState: PsiHelixFrameState;
  currentTime: number;
  durationSec: number;
  isPlaying: boolean;
  tension: number;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onAuditionToken: (token: PrimitiveToken) => void;
}

export const PsiHelixUnifiedView: React.FC<PsiHelixUnifiedViewProps> = ({
  psiState,
  currentTime,
  durationSec,
  isPlaying,
  tension,
  onTogglePlay,
  onSeek,
  onAuditionToken,
}) => {
  const fusionChain = useMemo(() => computeSequential33FusionChain(), []);
  const [selectedStep, setSelectedStep] = useState<number>(33);
  const [selectedPrime, setSelectedPrime] = useState<number | null>(null);

  const activeStepData = fusionChain[selectedStep - 1] ?? fusionChain[fusionChain.length - 1];
  const inspectedToken = useMemo(() => {
    if (selectedPrime === null) return psiState.dominantToken;
    return PRIMITIVE_TOKENS.find((t) => t.prime === selectedPrime) ?? psiState.dominantToken;
  }, [selectedPrime, psiState.dominantToken]);

  // Ruta SVG de la forma de onda vocal Φ_voz(p_k) (32 muestras)
  const voicePath = useMemo(() => {
    const wf = psiState.vozFormantes.waveform32;
    const width = 260;
    const height = 56;
    const mid = height * 0.5;
    let d = '';
    for (let i = 0; i < wf.length; i++) {
      const x = (i / Math.max(1, wf.length - 1)) * width;
      const y = mid - Math.max(-1, Math.min(1, wf[i])) * (height * 0.42);
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
    }
    return d.trim();
  }, [psiState.vozFormantes.waveform32]);

  const maxWeight = useMemo(() => {
    let m = 1;
    for (let i = 0; i < psiState.primeWeightsQ16.length; i++) {
      const v = Math.abs(psiState.primeWeightsQ16[i]);
      if (v > m) m = v;
    }
    return m;
  }, [psiState.primeWeightsQ16]);

  return (
    <div className="space-y-6">
      {/* Cabecera de la Ecuación Generadora Maestra */}
      <section className="cristal-panel rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <Atom className="h-4 w-4" />
              <span>Ecuación Maestra Unificada del Universo HELIX</span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
              Ψ_HELIX(t) = Σ₁³³ ⌊ G_k(p_k) · e^(−2κ_k t) · U_SU(2)(θ_k) · 2¹⁶ ⌋ ⊗ B₆(p_k)
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-400">
              Un único tensor entero exacto en aritmética Q16.16 sobre el anillo de 33 primos P₃₃
              genera sincrónicamente óptica Cauchy, cámara 6D, armonía pitagórica 432 Hz,
              formantes vocales F₁/F₂/F₃, física viscoelástica y sello criptográfico Merkle.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pausar evaluación' : 'Evaluar en vivo'}
            </button>
          </div>
        </div>

        {/* Barra de tiempo y métricas maestras */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Instante narrativo t</span>
              <span className="font-mono text-slate-200 tabular-nums">
                {currentTime.toFixed(2)} s / {durationSec.toFixed(0)} s · Tensión {(tension * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={durationSec}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Posición temporal de Ψ_HELIX"
              className="mt-2 w-full accent-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Tensor Ψ_HELIX Q16.16</div>
              <div className="mt-1 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                {psiState.psiMasterQ16.toLocaleString()}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                fnv1a {psiState.fnv1aHex}
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Fusión secuencial R₃₃</div>
              <div className="mt-1 font-mono text-sm font-semibold text-sky-300 tabular-nums">
                {psiState.sequentialActionQ16} Q16
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                {psiState.sequentialActionDecimal}
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Primo activo p* ∈ P₃₃</div>
              <div className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                p={psiState.dominantToken.prime} · {psiState.dominantToken.glyph}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                {psiState.dominantToken.name} ({psiState.vozFormantes.phoneme})
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Armónico dual p₂*</div>
              <div className="mt-1 font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                p={psiState.harmonicToken.prime} · {psiState.harmonicToken.glyph}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                {psiState.musica432.dualPrimeHz.toFixed(1)} Hz
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Los 6 Canales Sincrónicos B_6(p_k) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Proyección Simultánea de 6 Canales B₆(p_k)
          </h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            Actualización sincrónica por cuadro
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Canal 1 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                1. Imagen y Color Espectral (Cauchy)
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className="h-4 w-4 rounded border border-slate-700"
                  style={{ backgroundColor: psiState.imagenCauchy.hex }}
                  title={`Color principal ${psiState.imagenCauchy.hex}`}
                />
                <span
                  className="h-4 w-4 rounded border border-slate-700"
                  style={{ backgroundColor: psiState.imagenCauchy.rimHex }}
                  title={`Color de borde ${psiState.imagenCauchy.rimHex}`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">λ activa</div>
                <div className="text-slate-100">{psiState.imagenCauchy.wavelengthNm} nm</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">n(λ) Cauchy</div>
                <div className="text-sky-300">{psiState.imagenCauchy.nActive.toFixed(5)}</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Dispersión R/G/B</div>
                <div className="text-slate-300">
                  {psiState.imagenCauchy.nRed.toFixed(3)} / {psiState.imagenCauchy.nBlue.toFixed(3)}
                </div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Subsurface SSS</div>
                <div className="text-amber-300">
                  {(psiState.imagenCauchy.subsurfaceScatter * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* Canal 2 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                2. Video 6D, Bloch SU(2) y Weber
              </span>
              <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                {psiState.video6D.weberRenderFrame ? 'RENDER_FRAME' : 'HOLD_FRAME'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">θ_k Fibonacci</div>
                <div className="text-slate-100">{psiState.video6D.fibonacciThetaRad} rad</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">ΔI / I (Weber)</div>
                <div className="text-emerald-300">{psiState.video6D.weberDeltaRatio}</div>
              </div>
              <div className="cristal-panel-inset col-span-2 rounded p-2">
                <div className="text-[10px] text-slate-400">Espinor Bloch S² / Offset 6D</div>
                <div className="text-slate-200">
                  ({psiState.video6D.blochSpinor.join(', ')}) · Cam (
                  {psiState.video6D.cameraOffset.join(', ')})
                </div>
              </div>
            </div>
          </div>

          {/* Canal 3 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                3. Música Pitagórica 432 Hz
              </span>
              <button
                type="button"
                onClick={() => onAuditionToken(psiState.dominantToken)}
                className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-400/20"
              >
                <Volume2 className="h-3 w-3" />
                Escuchar {psiState.musica432.noteName}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Fundamental f_k</div>
                <div className="text-amber-300">{psiState.musica432.fundamentalHz.toFixed(2)} Hz</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Quinta (3/2)</div>
                <div className="text-slate-100">{psiState.musica432.fifthHz.toFixed(2)} Hz</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Sub-octava (1/2)</div>
                <div className="text-slate-200">{psiState.musica432.octaveHz.toFixed(2)} Hz</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Némesis e^(−2κt)</div>
                <div className="text-sky-300">{psiState.musica432.dampingEnvelope.toFixed(4)}</div>
              </div>
            </div>
          </div>

          {/* Canal 4 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                4. Voces, Formantes F₁/F₂/F₃ y Φ_voz
              </span>
              <span className="font-mono text-xs text-amber-300">
                {psiState.vozFormantes.glyph} {psiState.vozFormantes.phoneme}
              </span>
            </div>
            <div className="cristal-panel-inset rounded p-2">
              <svg
                viewBox="0 0 260 56"
                className="h-12 w-full"
                aria-label="Forma de onda vocal Φ_voz"
              >
                <line x1="0" y1="28" x2="260" y2="28" stroke="#1e293b" strokeWidth="1" />
                <path
                  d={voicePath}
                  fill="none"
                  stroke={psiState.imagenCauchy.rimHex}
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
              <div className="cristal-panel-inset rounded p-1.5 text-center">
                <div className="text-slate-400">F₁</div>
                <div className="text-slate-100">{psiState.vozFormantes.f1Hz} Hz</div>
              </div>
              <div className="cristal-panel-inset rounded p-1.5 text-center">
                <div className="text-slate-400">F₂</div>
                <div className="text-slate-100">{psiState.vozFormantes.f2Hz} Hz</div>
              </div>
              <div className="cristal-panel-inset rounded p-1.5 text-center">
                <div className="text-slate-400">Apertura</div>
                <div className="text-sky-300">{(psiState.vozFormantes.jawOpen * 100).toFixed(0)}%</div>
              </div>
            </div>
          </div>

          {/* Canal 5 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                5. Materia Viva (Cauchy + Curl 3D)
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                {psiState.materiaViscoQ16.material.nombre}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Esfuerzo σ_Q16</div>
                <div className="text-amber-300">{psiState.materiaViscoQ16.stressQ16}</div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">det(F) Jacobiano</div>
                <div className="text-emerald-300">{psiState.materiaViscoQ16.detJacobianF}</div>
              </div>
              <div className="cristal-panel-inset col-span-2 rounded p-2">
                <div className="text-[10px] text-slate-400">Vórtice Curl 3D · ∇·v</div>
                <div className="text-slate-200">
                  ({psiState.materiaViscoQ16.curlVelocity.join(', ')}) · ∇·v=
                  {psiState.materiaViscoQ16.curlDivergence}
                </div>
              </div>
            </div>
          </div>

          {/* Canal 6 */}
          <div className="cristal-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                6. Verdad, Espejo ±33 y Merkle
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {psiState.verdadMerkle.smtVerified ? 'SAT' : 'CHECK'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Polaridad Espejo</div>
                <div className="text-slate-100">
                  {psiState.verdadMerkle.mirrorParity > 0 ? '+33 (Áureo)' : '−33 (Inverso)'}
                </div>
              </div>
              <div className="cristal-panel-inset rounded p-2">
                <div className="text-[10px] text-slate-400">Firma Gödel P₃₃</div>
                <div className="truncate text-sky-300">{psiState.verdadMerkle.godelSignature}</div>
              </div>
              <div className="cristal-panel-inset col-span-2 rounded p-2">
                <div className="text-[10px] text-slate-400">SHA-256 del estado actual</div>
                <div className="truncate text-slate-300">{psiState.verdadMerkle.frameDigestHex}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Matriz Interactiva de los 33 Primos P_33 */}
      <section className="cristal-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Waves className="h-4 w-4 text-sky-400" />
              Anillo P₃₃: 33 Primos, Runas, Frecuencias 432 Hz y Formantes Vocales
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pulsa cualquier primo para audicionar su tono pitagórico + formantes vocales F₁/F₂ y
              consultar su acoplamiento material.
            </p>
          </div>
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            Inspect: p={inspectedToken.prime} · {inspectedToken.glyph} ({inspectedToken.phoneme}) ·{' '}
            {inspectedToken.frequency432Hz.toFixed(1)} Hz · {inspectedToken.wavelengthNm} nm ·{' '}
            {inspectedToken.atlasMaterialId}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-11">
          {PRIMITIVE_TOKENS.map((tok, idx) => {
            const w = Math.abs(psiState.primeWeightsQ16[idx] ?? 0);
            const ratio = Math.min(1, w / maxWeight);
            const isDom = tok.prime === psiState.dominantToken.prime;
            const isSelected = tok.prime === inspectedToken.prime;
            return (
              <button
                key={tok.prime}
                type="button"
                onClick={() => {
                  setSelectedPrime(tok.prime);
                  onAuditionToken(tok);
                }}
                className={`group rounded-lg border p-2 text-left transition-colors ${
                  isDom
                    ? 'border-amber-400 bg-amber-400/15'
                    : isSelected
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                  <span>p={tok.prime}</span>
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: tok.colorHex }}
                  />
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-base font-semibold text-white">{tok.glyph}</span>
                  <span className="font-mono text-[10px] text-slate-300">{tok.phoneme}</span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${Math.max(8, Math.round(ratio * 100))}%`,
                      backgroundColor: tok.colorHex,
                    }}
                  />
                </div>
                <div className="mt-1 truncate font-mono text-[9px] text-slate-400 tabular-nums">
                  {tok.frequency432Hz.toFixed(0)}Hz · {tok.wavelengthNm.toFixed(0)}nm
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cadena Secuencial de Fusión de las 33 Ecuaciones R_1 -> R_33 */}
      <section className="cristal-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Layers className="h-4 w-4 text-amber-400" />
              Mezcla Secuencial Exacta de las 33 Leyes (R₁ → R₃₃)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Cada paso combina el estado acumulado Rₖ₋₁ con la nueva ley Lₖ mediante acoplamiento
              no-lineal (Rₖ₋₁ + Lₖ)/2 + (1/12)·Rₖ₋₁·Lₖ en el subanillo P₃₃.
            </p>
          </div>
          <div className="font-mono text-xs text-emerald-300 tabular-nums">
            Paso {activeStepData.step}/33 · p={activeStepData.prime} ·{' '}
            {activeStepData.denominatorInP33 ? 'Clausura P₃₃ exacta' : 'Normalizado'}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="cristal-panel-inset rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-amber-300">
                  Paso R_{activeStepData.step} · {activeStepData.lawId}
                </span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {activeStepData.cumulativeQ16} Q16 ({activeStepData.cumulativeDecimal})
                </span>
              </div>
              <div className="text-sm font-semibold text-white">{activeStepData.lawName}</div>
              <div className="rounded bg-slate-950 px-3 py-2 font-mono text-xs text-sky-300">
                {activeStepData.equationPlain}
              </div>
              <div className="flex items-start gap-2 text-xs text-slate-300">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>{activeStepData.emergingCapability}</span>
              </div>
              <div className="pt-1">
                <label htmlFor="fusion-step-slider" className="block text-[11px] text-slate-400">
                  Inspeccionar paso de fusión (1 – 33):
                </label>
                <input
                  id="fusion-step-slider"
                  type="range"
                  min={1}
                  max={fusionChain.length}
                  value={selectedStep}
                  onChange={(e) => setSelectedStep(Number(e.target.value))}
                  className="mt-1.5 w-full accent-amber-400"
                />
              </div>
            </div>
          </div>

          <div className="max-h-64 overflow-auto rounded-lg border border-slate-800 lg:col-span-7">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">Ley / Ecuación</th>
                  <th className="px-3 py-2 font-medium">Primo</th>
                  <th className="px-3 py-2 text-right font-medium">Hz / λ</th>
                  <th className="px-3 py-2 text-right font-medium">R_k (Q16)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {fusionChain.map((row) => (
                  <tr
                    key={row.step}
                    onClick={() => setSelectedStep(row.step)}
                    className={`cursor-pointer transition-colors ${
                      row.step === selectedStep
                        ? 'bg-amber-400/15 text-white'
                        : 'text-slate-300 hover:bg-slate-900/60'
                    }`}
                  >
                    <td className="px-3 py-1.5 text-slate-400">R{row.step}</td>
                    <td className="px-3 py-1.5 font-sans text-xs">{row.lawName}</td>
                    <td className="px-3 py-1.5 text-sky-300">
                      {row.glyph} p={row.prime}
                    </td>
                    <td className="px-3 py-1.5 text-right text-slate-300">
                      {row.freq432Hz.toFixed(0)}Hz · {row.wavelengthNm.toFixed(0)}nm
                    </td>
                    <td className="px-3 py-1.5 text-right text-amber-300">{row.cumulativeQ16}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
