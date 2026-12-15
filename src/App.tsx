/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Columns2,
  Package,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { EJEMPLO_CAPERUCITA, Recipe } from './comic.schema';
import { RECIPE_PRESETS } from './engine/presets';
import {
  evaluateTensionAt,
  runZ3SemanticVerification,
} from './engine/deterministic';
import { HarmonicSynthesizer } from './engine/audioSynthesizer';
import { evaluatePsiHelixForRecipe } from './engine/psiHelixMaster';
import { recipeToQOmega } from './engine/qomegaParser';
import { TeatroDimensionalCanvas } from './components/TeatroDimensionalCanvas';
import { SintergiaCanvas } from './components/SintergiaCanvas';
import { TimelineControls } from './components/TimelineControls';
import { HermeticLawsInspector } from './components/HermeticLawsInspector';
import { AgentsDirectorPanel } from './components/AgentsDirectorPanel';
import { Z3AuditModal } from './components/Z3AuditModal';
import { RecipeCodeModal } from './components/RecipeCodeModal';
import { RenderModal } from './components/RenderModal';
import { CristalMediaLoader } from './components/CristalMediaLoader';
import { PsiHelixUnifiedView } from './components/PsiHelixUnifiedView';
import type { PrimitiveToken } from './data/runes';

type StudioTab = 'teatro' | 'sintergia' | 'ecuacion' | 'leyes' | 'visor';

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('teatro');
  const [splitStage, setSplitStage] = useState(true);
  const [recipe, setRecipe] = useState<Recipe>(RECIPE_PRESETS['galdr-teaser-00'] ?? EJEMPLO_CAPERUCITA);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const [z3ModalOpen, setZ3ModalOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [renderModalOpen, setRenderModalOpen] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [loadedCristalBlob, setLoadedCristalBlob] = useState<{
    blob: Blob;
    filename: string;
  } | null>(null);

  const synthRef = useRef<HarmonicSynthesizer | null>(null);
  const lastChimedCueRef = useRef<string | null>(null);
  const lastRafTsRef = useRef<number | null>(null);

  const durationSec = Math.max(1, recipe.vibration.durationMs / 1000);

  // Tensión instantánea derivada de las leyes de Vibración y Ritmo
  const tension = useMemo(
    () =>
      evaluateTensionAt(
        currentTime,
        recipe.vibration.beats,
        recipe.rhythm.tensionCurve,
        recipe.rhythm.dissipationK,
      ),
    [currentTime, recipe.vibration.beats, recipe.rhythm.tensionCurve, recipe.rhythm.dissipationK],
  );

  // Tensor unificado Ψ_HELIX(t) evaluado una única vez por instante para los 6 canales sincrónicos
  const psiState = useMemo(
    () => evaluatePsiHelixForRecipe(recipe, currentTime),
    [recipe, currentTime],
  );

  // activeCues derivado con useMemo (nunca setActiveCues dentro de useEffect)
  const activeCues = useMemo(
    () => recipe.causeEffect.cues.filter((c) => Math.abs(c.t - currentTime) < 1.25),
    [recipe.causeEffect.cues, currentTime],
  );

  const z3Report = useMemo(() => runZ3SemanticVerification(recipe), [recipe]);
  const qomegaScript = useMemo(() => recipeToQOmega(recipe), [recipe]);

  // Gestión del sintetizador pitagórico 432 Hz acoplado a Ψ_HELIX(t)
  useEffect(() => {
    if (!synthRef.current) {
      synthRef.current = new HarmonicSynthesizer();
    }
    const synth = synthRef.current;
    synth.setMuted(isMuted);
    if (isPlaying) {
      synth.start();
    } else {
      synth.stop();
    }
  }, [isPlaying, isMuted]);

  useEffect(() => {
    if (isPlaying && synthRef.current) {
      synthRef.current.update(tension, recipe.rhythm.dissipationK, currentTime, psiState);
    }
  }, [isPlaying, tension, recipe.rhythm.dissipationK, currentTime, psiState]);

  useEffect(() => {
    if (!isPlaying || isMuted || activeCues.length === 0) return;
    const latest = activeCues[activeCues.length - 1];
    const cueKey = `${recipe.id}:${latest.t}:${latest.track}`;
    if (lastChimedCueRef.current !== cueKey) {
      lastChimedCueRef.current = cueKey;
      synthRef.current?.triggerCueChime(tension, psiState.musica432.fundamentalHz);
    }
  }, [activeCues, isMuted, isPlaying, recipe.id, tension, psiState.musica432.fundamentalHz]);

  // Bucle requestAnimationFrame limpio: se detiene cuando !isPlaying
  useEffect(() => {
    if (!isPlaying) {
      lastRafTsRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (ts: number) => {
      if (lastRafTsRef.current === null) {
        lastRafTsRef.current = ts;
      }
      const deltaSec = Math.min(0.1, (ts - lastRafTsRef.current) / 1000) * speed;
      lastRafTsRef.current = ts;

      setCurrentTime((prev) => {
        const next = prev + deltaSec;
        if (next >= durationSec) {
          setIsPlaying(false);
          return durationSec;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, durationSec]);

  useEffect(() => {
    return () => {
      synthRef.current?.stop();
    };
  }, []);

  const handleSelectPreset = useCallback((id: string) => {
    const found = RECIPE_PRESETS[id];
    if (!found) return;
    setIsPlaying(false);
    setCurrentTime(0);
    setSnapshotUrl(null);
    lastChimedCueRef.current = null;
    setRecipe(found);
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    lastChimedCueRef.current = null;
  }, []);

  const handleOpenInViewer = useCallback((blob: Blob, filename: string) => {
    setLoadedCristalBlob({ blob, filename });
    setActiveTab('visor');
  }, []);

  const handleAuditionPrime = useCallback((token: PrimitiveToken) => {
    if (!synthRef.current) {
      synthRef.current = new HarmonicSynthesizer();
    }
    synthRef.current.auditionPrimeToken(token);
  }, []);

  const slug = recipe.id === 'caperucita-cap-01' ? 'caperucita-cap1' : recipe.id;

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      {/* Barra superior de 3 zonas */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-3.5">
          {/* Zona 1: Marca */}
          <div className="shrink-0 whitespace-nowrap">
            <span className="font-display text-lg font-bold tracking-wide text-white">
              Cristal Cómics
            </span>
            <span className="ml-2.5 hidden font-mono text-xs text-slate-400 sm:inline">
              · Sintergia Ψ_HELIX
            </span>
          </div>

          {/* Zona 2: Navegación */}
          <nav
            aria-label="Vistas del estudio"
            className="flex items-center gap-1.5 overflow-x-auto"
          >
            {(
              [
                ['teatro', 'Teatro 3D'],
                ['sintergia', 'Sintergia Vivo'],
                ['ecuacion', 'Ecuación Ψ_HELIX'],
                ['leyes', '8 Leyes y Z3'],
                ['visor', 'Visor .cristal'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zona 3: Acción primaria */}
          <button
            type="button"
            onClick={() => setRenderModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
          >
            <Package className="h-3.5 w-3.5" />
            Empaquetar .cristal
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-6">
        {/* Selector de obra, vista dual y accesos directos */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="preset-select" className="text-xs font-medium text-slate-400">
              Obra canónica:
            </label>
            <select
              id="preset-select"
              value={recipe.id}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
            >
              {Object.values(RECIPE_PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.id} · {preset.universo}
                </option>
              ))}
            </select>

            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {recipe.vibration.fps} fps · p={psiState.dominantToken.prime} ({psiState.musica432.fundamentalHz.toFixed(0)} Hz)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(activeTab === 'teatro' || activeTab === 'sintergia') && (
              <button
                type="button"
                onClick={() => setSplitStage((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  splitStage
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Escenario dual
              </button>
            )}

            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5 text-sky-400" />
              Recipe / .qomega
            </button>

            <button
              type="button"
              onClick={() => setZ3ModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                z3Report.valid
                  ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-950/25 text-rose-300'
              }`}
            >
              {z3Report.valid ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              SMT {z3Report.status}
            </button>
          </div>
        </section>

        {/* Escenario principal */}
        {(activeTab === 'teatro' || activeTab === 'sintergia') && (
          <section className="space-y-5">
            {splitStage ? (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <TeatroDimensionalCanvas
                  recipe={recipe}
                  currentTime={currentTime}
                  tension={tension}
                  activeCues={activeCues}
                  isPlaying={isPlaying}
                  psiState={psiState}
                  onSnapshot={setSnapshotUrl}
                />
                <SintergiaCanvas
                  recipe={recipe}
                  currentTime={currentTime}
                  tension={tension}
                  isPlaying={isPlaying}
                  psiState={psiState}
                />
              </div>
            ) : activeTab === 'teatro' ? (
              <TeatroDimensionalCanvas
                recipe={recipe}
                currentTime={currentTime}
                tension={tension}
                activeCues={activeCues}
                isPlaying={isPlaying}
                psiState={psiState}
                onSnapshot={setSnapshotUrl}
              />
            ) : (
              <SintergiaCanvas
                recipe={recipe}
                currentTime={currentTime}
                tension={tension}
                isPlaying={isPlaying}
                psiState={psiState}
              />
            )}

            <TimelineControls
              currentTime={currentTime}
              durationSec={durationSec}
              isPlaying={isPlaying}
              speed={speed}
              isMuted={isMuted}
              tension={tension}
              beats={recipe.vibration.beats}
              snapshotAt={recipe.unity.snapshotAt}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onReset={handleReset}
              onSeek={(t) => setCurrentTime(Math.max(0, Math.min(durationSec, t)))}
              onSpeedChange={setSpeed}
              onToggleMute={() => setIsMuted((m) => !m)}
            />

            {snapshotUrl && (
              <div className="cristal-panel flex items-center justify-between gap-4 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={snapshotUrl}
                    alt="Fotograma capturado del Teatro Dimensional"
                    className="h-14 w-24 rounded-md border border-slate-700 object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Fotograma capturado del lienzo dimensional
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-400">
                      Instante t = {currentTime.toFixed(1)} s · Tensión {(tension * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
                <a
                  href={snapshotUrl}
                  download={`${slug}-frame-${Math.round(currentTime)}s.png`}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  Guardar PNG
                </a>
              </div>
            )}

            <AgentsDirectorPanel
              recipe={recipe}
              onUpdateRecipe={(next) => setRecipe(next)}
              onOpenZ3Modal={() => setZ3ModalOpen(true)}
            />
          </section>
        )}

        {activeTab === 'ecuacion' && (
          <PsiHelixUnifiedView
            psiState={psiState}
            currentTime={currentTime}
            durationSec={durationSec}
            isPlaying={isPlaying}
            tension={tension}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={(t) => setCurrentTime(Math.max(0, Math.min(durationSec, t)))}
            onAuditionToken={handleAuditionPrime}
          />
        )}

        {activeTab === 'leyes' && (
          <HermeticLawsInspector
            recipe={recipe}
            z3Report={z3Report}
            onUpdateRecipe={(next) => setRecipe(next)}
            onOpenZ3Modal={() => setZ3ModalOpen(true)}
          />
        )}

        {activeTab === 'visor' && (
          <CristalMediaLoader externalBlob={loadedCristalBlob} />
        )}
      </main>

      <Z3AuditModal
        isOpen={z3ModalOpen}
        onClose={() => setZ3ModalOpen(false)}
        recipeId={recipe.id}
        report={z3Report}
      />

      <RecipeCodeModal
        isOpen={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        recipe={recipe}
        onApplyRecipe={(next) => {
          setIsPlaying(false);
          setCurrentTime(0);
          setRecipe(next);
        }}
      />

      <RenderModal
        isOpen={renderModalOpen}
        onClose={() => setRenderModalOpen(false)}
        recipeTitle={recipe.id}
        initialFps={recipe.vibration.fps}
        initialFramesTotales={recipe.id === 'caperucita-cap-01' ? 400 : Math.min(20000, Math.max(120, Math.round(durationSec * 2)))}
        qomegaScript={qomegaScript}
        slug={slug}
        onOpenInViewer={handleOpenInViewer}
      />
    </div>
  );
}

