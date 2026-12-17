import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Clapperboard,
  Copy,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  Waves,
} from 'lucide-react';
import { Recipe } from '../comic.schema';
import { PRIMITIVE_TOKENS, PrimitiveToken } from '../data/runes';
import {
  computeTotal56Unification,
  evaluatePsiHelixForRecipe,
  PsiHelixFrameState,
  Unified56Category,
} from '../engine/psiHelixMaster';
import {
  generateUnifiedCinematographyPlan,
  generateUnifiedTexts,
  recordUnifiedVideoClip,
  RecordedUnifiedVideo,
  renderUnifiedArtworkFrame,
  UnifiedImageMode,
} from '../engine/unifiedMediaSynthesizer';
import { resolveSceneForRecipeBeat, STORYBOOK_ASSETS } from '../motor/storybookAssets';

interface PsiHelixUnifiedViewProps {
  recipe: Recipe;
  psiState: PsiHelixFrameState;
  currentTime: number;
  durationSec: number;
  isPlaying: boolean;
  tension: number;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onAuditionToken: (token: PrimitiveToken) => void;
}

type CreativeOutputTab = 'textos' | 'imagenes' | 'videos' | 'cinematografia';
type ChainFilter = 'todas' | Unified56Category;

export const PsiHelixUnifiedView: React.FC<PsiHelixUnifiedViewProps> = ({
  recipe,
  psiState,
  currentTime,
  durationSec,
  isPlaying,
  tension,
  onTogglePlay,
  onSeek,
  onAuditionToken,
}) => {
  const [creativeTab, setCreativeTab] = useState<CreativeOutputTab>('imagenes');
  const [chainFilter, setChainFilter] = useState<ChainFilter>('todas');
  const [selectedStep, setSelectedStep] = useState<number>(56);
  const [selectedPrime, setSelectedPrime] = useState<number | null>(null);
  const [includeHudOnImage, setIncludeHudOnImage] = useState<boolean>(true);
  const [imageMode, setImageMode] = useState<UnifiedImageMode>('fusion');
  const [bgLoadedTick, setBgLoadedTick] = useState<number>(0);
  const [generatedGallery, setGeneratedGallery] = useState<
    Array<{ label: string; act: number; timeSec: number; dataUrl: string }>
  >([]);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  // Estado del generador de Video real
  const [videoDurationSec, setVideoDurationSec] = useState<number>(5);
  const [videoRecording, setVideoRecording] = useState<boolean>(false);
  const [videoProgressPct, setVideoProgressPct] = useState<number>(0);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [recordedVideo, setRecordedVideo] = useState<RecordedUnifiedVideo | null>(null);
  const recordedVideoUrlRef = useRef<string | null>(null);

  // Canvas de imagen procedural unificada
  const artworkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImagesRef = useRef<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    Object.values(STORYBOOK_ASSETS).forEach((entry) => {
      if (!bgImagesRef.current[entry.imageUrl]) {
        const img = new Image();
        img.onload = () => setBgLoadedTick((n) => n + 1);
        img.src = entry.imageUrl;
        bgImagesRef.current[entry.imageUrl] = img;
        if (img.complete && img.naturalWidth > 0) {
          setBgLoadedTick((n) => n + 1);
        }
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (recordedVideoUrlRef.current) {
        URL.revokeObjectURL(recordedVideoUrlRef.current);
        recordedVideoUrlRef.current = null;
      }
    };
  }, []);

  const activePolaritySign = useMemo(() => {
    const vals = Object.values(recipe.polarity.states);
    return vals.filter(Boolean).length >= vals.length / 2 ? 1 : -1;
  }, [recipe.polarity.states]);

  const total56 = useMemo(
    () =>
      computeTotal56Unification({
        seed: recipe.mentalism.seed,
        tension,
        dissipationK: recipe.rhythm.dissipationK,
        tSec: currentTime,
        polarityBalance: activePolaritySign,
        activeAct: 2,
        fps: recipe.vibration.fps,
        layersCount: recipe.dimensioning.layers.length,
        beatsCount: recipe.vibration.beats.length,
      }),
    [
      recipe.mentalism.seed,
      recipe.rhythm.dissipationK,
      recipe.vibration.fps,
      recipe.dimensioning.layers.length,
      recipe.vibration.beats.length,
      tension,
      currentTime,
      activePolaritySign,
    ],
  );

  const unifiedTexts = useMemo(
    () => generateUnifiedTexts(psiState, recipe),
    [psiState, recipe],
  );

  const cinematographyShots = useMemo(
    () => generateUnifiedCinematographyPlan(recipe),
    [recipe],
  );

  // Render en vivo de la imagen procedural desde el resultado único Ω_56 / Ψ_HELIX(t)
  useEffect(() => {
    if (creativeTab !== 'imagenes') return;
    const canvas = artworkCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const beat =
      recipe.vibration.beats.reduce(
        (acc, b) => (currentTime >= b.t ? b : acc),
        recipe.vibration.beats[0],
      ) ?? recipe.vibration.beats[0];
    const asset = resolveSceneForRecipeBeat(
      recipe.id,
      recipe.universo,
      beat?.label ?? '',
      beat?.act ?? 1,
    );
    const bgImg = bgImagesRef.current[asset.imageUrl] ?? null;

    renderUnifiedArtworkFrame(
      ctx,
      canvas.width,
      canvas.height,
      psiState,
      recipe,
      currentTime * 0.45,
      bgImg,
      includeHudOnImage,
      imageMode,
      bgImagesRef.current,
    );
  }, [creativeTab, psiState, recipe, currentTime, includeHudOnImage, imageMode, bgLoadedTick]);

  // Galería automática de 4 escenas PNG reales derivadas de Ω_56 (sin recalcular a 60fps)
  useEffect(() => {
    if (creativeTab !== 'imagenes') return;
    const offscreen = document.createElement('canvas');
    offscreen.width = 640;
    offscreen.height = 360;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    const beats = recipe.vibration.beats;
    const indices = [
      0,
      Math.floor(beats.length * 0.33),
      Math.floor(beats.length * 0.66),
      Math.max(0, beats.length - 1),
    ];
    const cards = indices.map((idx, slot) => {
      const b = beats[idx] ?? beats[0];
      const tSec = b?.t ?? slot * 10;
      const framePsi = evaluatePsiHelixForRecipe(recipe, tSec);
      const asset = resolveSceneForRecipeBeat(
        recipe.id,
        recipe.universo,
        b?.label ?? '',
        b?.act ?? 1,
      );
      const bgImg = bgImagesRef.current[asset.imageUrl] ?? null;
      renderUnifiedArtworkFrame(
        ctx,
        offscreen.width,
        offscreen.height,
        framePsi,
        recipe,
        tSec * 0.45,
        bgImg,
        includeHudOnImage,
        imageMode === 'pura' ? 'pura' : 'fusion',
      );
      return {
        label: b?.label ?? asset.title,
        act: b?.act ?? 1,
        timeSec: tSec,
        dataUrl: offscreen.toDataURL('image/png'),
      };
    });
    setGeneratedGallery(cards);
  }, [creativeTab, recipe, bgLoadedTick, includeHudOnImage, imageMode]);

  const filteredSteps = useMemo(() => {
    if (chainFilter === 'todas') return total56.steps;
    return total56.steps.filter((s) => s.category === chainFilter);
  }, [total56.steps, chainFilter]);

  const activeStepData = total56.steps[selectedStep - 1] ?? total56.steps[total56.steps.length - 1];
  const inspectedToken = useMemo(() => {
    if (selectedPrime === null) return psiState.dominantToken;
    return PRIMITIVE_TOKENS.find((t) => t.prime === selectedPrime) ?? psiState.dominantToken;
  }, [selectedPrime, psiState.dominantToken]);

  const maxWeight = useMemo(() => {
    let m = 1;
    for (let i = 0; i < psiState.primeWeightsQ16.length; i++) {
      const v = Math.abs(psiState.primeWeightsQ16[i]);
      if (v > m) m = v;
    }
    return m;
  }, [psiState.primeWeightsQ16]);

  const handleCopyText = async (label: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedLabel(label);
      window.setTimeout(() => setCopiedLabel(null), 1800);
    } catch {
      // Ignorar si clipboard no está permitido
    }
  };

  const handleDownloadText = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadArtworkPng = () => {
    const canvas = artworkCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recipe.id}-omega56-${Math.round(currentTime)}s.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleGenerateVideo = async () => {
    setVideoError(null);
    setVideoRecording(true);
    setVideoProgressPct(0);
    try {
      const res = await recordUnifiedVideoClip(
        recipe,
        currentTime,
        videoDurationSec,
        (pct) => setVideoProgressPct(pct),
      );
      if (recordedVideoUrlRef.current) {
        URL.revokeObjectURL(recordedVideoUrlRef.current);
      }
      recordedVideoUrlRef.current = res.url;
      setRecordedVideo(res);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'No se pudo sintetizar el clip de video.',
      );
    } finally {
      setVideoRecording(false);
    }
  };

  const handleDownloadCinematographyPlan = () => {
    const lines = [
      `PLAN CINEMATOGRÁFICO UNIFICADO Ω_56 — ${recipe.id}`,
      `Resultado único actual: Ω_56=${psiState.fusion56.omega56Q16} Q16 (${psiState.fusion56.omega56Fraction}) | Ψ=${psiState.psiMasterQ16}`,
      '',
      ...cinematographyShots.map(
        (s) =>
          `PLANO ${String(s.shotNumber).padStart(2, '0')} [Acto ${s.act} · t=${s.timeSec}s · ${s.durationSec}s]\n` +
          `  Encuadre: ${s.shotType} · Lente ${s.focalMm}mm (${s.apertureF})\n` +
          `  Cámara 6D: ${s.camera6D}\n` +
          `  Luz Cauchy: ${s.wavelengthNm} nm (${s.colorHex} / borde ${s.rimHex}) · ${s.polarity}\n` +
          `  Audio/Voz: ${s.musicNote} (${s.freq432Hz.toFixed(1)} Hz) · ${s.phoneme} (${s.formantSummary})\n` +
          `  Resultado Ω_56=${s.omega56Q16} · Ψ=${s.psiMasterQ16} · σ=${s.stressQ16}\n` +
          `  Acción: ${s.beatLabel}\n` +
          `  Notas: ${s.directorNotes}\n`,
      ),
    ];
    handleDownloadText(`${recipe.id}-plan-cinematografico.txt`, lines.join('\n'));
  };

  return (
    <div className="space-y-6">
      {/* Cabecera: Una sola ecuación de 56 componentes -> 1 único resultado */}
      <section className="cristal-panel rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <Atom className="h-4 w-4" />
              <span>Unificación Total 56 → 1 (33 Leyes Matemáticas + 8 Herméticas + 15 Materiales)</span>
            </div>
            <h1 className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
              Ω₅₆(t) = ∏₁³³ L_k ⊗ ∏₁⁸ H_j ⊗ ∏₁¹⁵ M_m ⟹ Ψ_HELIX(t)
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-400">
              Todas las 33 leyes matemáticas, las 8 Leyes Herméticas y los 15 materiales físicos se
              mezclan en una única ecuación algebraica racional sobre P₃₃ (clausura exacta). Ese
              resultado único genera directamente textos, imágenes, videos y cinematografía.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pausar ecuación' : 'Animar en vivo'}
            </button>
          </div>
        </div>

        {/* Barra temporal y el Único Resultado Unificado */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Instante t de la obra</span>
              <span className="font-mono text-slate-200 tabular-nums">
                {currentTime.toFixed(1)} s / {durationSec.toFixed(0)} s · Tensión{' '}
                {(tension * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={durationSec}
              step={0.5}
              value={currentTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Posición temporal de Ω_56"
              className="mt-2 w-full accent-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-8">
            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Resultado Único Ω₅₆</div>
              <div className="mt-1 font-mono text-sm font-semibold text-amber-300 tabular-nums">
                {psiState.fusion56.omega56Q16} Q16
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                {psiState.fusion56.omega56Decimal} · {psiState.fusion56.allInP33 ? 'P₃₃ Exacto' : 'Norm'}
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Tensor Maestro Ψ_HELIX</div>
              <div className="mt-1 font-mono text-sm font-semibold text-sky-300 tabular-nums">
                {psiState.psiMasterQ16.toLocaleString()} Q16
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                fnv1a {psiState.fnv1aHex}
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Color & Luz Única</div>
              <div className="mt-1 flex items-center gap-2 font-mono text-sm font-semibold text-white tabular-nums">
                <span
                  className="h-3.5 w-3.5 rounded border border-slate-600"
                  style={{ backgroundColor: psiState.imagenCauchy.hex }}
                />
                {psiState.imagenCauchy.hex}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                {psiState.imagenCauchy.wavelengthNm} nm · {psiState.musica432.fundamentalHz.toFixed(1)} Hz
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Materia Única (15/15)</div>
              <div className="mt-1 font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                σ={psiState.materiaViscoQ16.stressQ16} Q16
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                cohesión {total56.blendedMaterial.cohesion} · n={total56.blendedMaterial.refraccion}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Estudio Generador Multimedia desde el Resultado Único */}
      <section className="cristal-panel rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Producción Creativa Directa desde el Resultado Único Ω₅₆ / Ψ_HELIX(t)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Mueve la línea de tiempo o cambia la obra: el mismo escalar único genera textos,
              imágenes PNG, videos WebM con audio 432 Hz y cinematografía completa.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['imagenes', 'Imágenes (PNG)', ImageIcon],
                ['videos', 'Videos (WebM)', Film],
                ['textos', 'Textos y Guion', FileText],
                ['cinematografia', 'Cinematografía', Clapperboard],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCreativeTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  creativeTab === id
                    ? 'bg-amber-400 font-semibold text-slate-950'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* SUB-VISTA 1: IMÁGENES */}
        {creativeTab === 'imagenes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['fusion', 'Fusión Escena + Ω₅₆'],
                    ['pura', 'Ecuación Pura'],
                    ['comic4', 'Cómic 4 Viñetas'],
                  ] as const
                ).map(([mId, mLabel]) => (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setImageMode(mId)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      imageMode === mId
                        ? 'bg-sky-400 font-semibold text-slate-950'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:text-white'
                    }`}
                  >
                    {mLabel}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleDownloadArtworkPng}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar Imagen PNG (1280×720)
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#04060d]">
              <canvas
                ref={artworkCanvasRef}
                width={1280}
                height={720}
                className="block aspect-video w-full"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={includeHudOnImage}
                  onChange={(e) => setIncludeHudOnImage(e.target.checked)}
                  className="accent-amber-400"
                />
                Incluir firma matemática Ω₅₆ y subtítulo en la imagen exportada
              </label>

              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                Modo {imageMode.toUpperCase()} · {psiState.imagenCauchy.wavelengthNm} nm ·{' '}
                {psiState.dominantToken.glyph} (p={psiState.dominantToken.prime})
              </span>
            </div>

            {generatedGallery.length > 0 && (
              <div className="space-y-2.5 border-t border-slate-800 pt-4">
                <div className="text-xs font-semibold text-slate-200">
                  Secuencia de 4 Viñetas PNG Sintetizadas desde Ω₅₆
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {generatedGallery.map((card, i) => (
                    <div
                      key={`${card.timeSec}-${i}`}
                      className="cristal-panel-inset overflow-hidden rounded-lg"
                    >
                      <button
                        type="button"
                        onClick={() => onSeek(card.timeSec)}
                        className="block w-full text-left"
                        title="Ir a este instante en la obra"
                      >
                        <img
                          src={card.dataUrl}
                          alt={`Acto ${card.act}: ${card.label}`}
                          className="aspect-video w-full object-cover"
                        />
                      </button>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-200">
                            Acto {card.act} · t={card.timeSec}s
                          </div>
                          <div className="truncate text-slate-400">{card.label}</div>
                        </div>
                        <a
                          href={card.dataUrl}
                          download={`${recipe.id}-acto${card.act}-${Math.round(card.timeSec)}s.png`}
                          className="shrink-0 rounded border border-slate-700 bg-slate-900 p-1.5 text-amber-300 hover:border-amber-400"
                          title="Descargar esta viñeta PNG"
                        >
                          <Download className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-VISTA 2: VIDEOS */}
        {creativeTab === 'videos' && (
          <div className="space-y-4">
            <div className="cristal-panel-inset rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Sintetizador de Video Real (1280×720 · Audio 432 Hz acoplado)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Graba una secuencia continua conducida fotograma a fotograma por las 56
                    componentes desde t = {currentTime.toFixed(1)} s con su pista estéreo pitagórica
                    y formantes vocales.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={videoDurationSec}
                    onChange={(e) => setVideoDurationSec(Number(e.target.value))}
                    disabled={videoRecording}
                    aria-label="Duración del clip de video"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
                  >
                    <option value={3}>3 segundos</option>
                    <option value={5}>5 segundos</option>
                    <option value={8}>8 segundos</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => void handleGenerateVideo()}
                    disabled={videoRecording}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap"
                  >
                    {videoRecording ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Film className="h-3.5 w-3.5" />
                    )}
                    {videoRecording
                      ? `Renderizando (${videoProgressPct}%)`
                      : 'Generar Video Real (.webm)'}
                  </button>
                </div>
              </div>

              {videoRecording && (
                <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${videoProgressPct}%` }}
                  />
                </div>
              )}

              {videoError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
                  {videoError}
                </div>
              )}

              {recordedVideo && (
                <div className="space-y-3 border-t border-slate-800 pt-4">
                  <video
                    controls
                    src={recordedVideo.url}
                    className="aspect-video w-full rounded-lg border border-slate-800 bg-black"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-slate-300 tabular-nums">
                      {recordedVideo.filename} · {(recordedVideo.blob.size / 1024).toFixed(0)} KB ·{' '}
                      {recordedVideo.durationSec}s
                    </span>
                    <a
                      href={recordedVideo.url}
                      download={recordedVideo.filename}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar Video
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-VISTA 3: TEXTOS */}
        {creativeTab === 'textos' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="cristal-panel-inset rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300">
                    Prosa Literaria Derivada de Ω₅₆
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyText('prosa', unifiedTexts.literaryProse)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedLabel === 'prosa' ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {unifiedTexts.literaryProse}
                </p>
              </div>

              <div className="cristal-panel-inset rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-300">
                    Prompt Visual Espectral (Cauchy + 15 Materiales)
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyText('prompt', unifiedTexts.visualPrompt)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedLabel === 'prompt' ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <p className="font-mono text-xs leading-relaxed text-slate-300">
                  {unifiedTexts.visualPrompt}
                </p>
              </div>
            </div>

            <div className="cristal-panel-inset rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-300">
                  Guion Técnico de Escena y Cierre Formal
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleCopyText('guion', unifiedTexts.fullDocumentText)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedLabel === 'guion' ? 'Copiado' : 'Copiar todo'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadText(
                        `${recipe.id}-texto-unificado-${Math.round(currentTime)}s.txt`,
                        unifiedTexts.fullDocumentText,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar .txt
                  </button>
                </div>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
                {unifiedTexts.screenplayAction}
              </pre>
            </div>
          </div>
        )}

        {/* SUB-VISTA 4: CINEMATOGRAFÍA */}
        {creativeTab === 'cinematografia' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Pulsa cualquier plano para posicionar el estudio completo (3D, 2D, Imagen, Texto y
                Audio 432 Hz) en ese instante exacto.
              </p>
              <button
                type="button"
                onClick={handleDownloadCinematographyPlan}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar Plan Cinematográfico (.txt)
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Plano</th>
                    <th className="px-3 py-2.5 font-medium">Lente / Cámara 6D</th>
                    <th className="px-3 py-2.5 font-medium">Luz Cauchy</th>
                    <th className="px-3 py-2.5 font-medium">Audio 432 Hz / Voz</th>
                    <th className="px-3 py-2.5 text-right font-medium">Ω₅₆ · Ψ (Q16)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  {cinematographyShots.map((shot) => {
                    const isCurrent =
                      currentTime >= shot.timeSec &&
                      currentTime < shot.timeSec + shot.durationSec;
                    return (
                      <tr
                        key={shot.shotNumber}
                        onClick={() => onSeek(shot.timeSec)}
                        className={`cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-amber-400/15 text-white'
                            : 'text-slate-300 hover:bg-slate-900/60'
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-white">
                            #{String(shot.shotNumber).padStart(2, '0')} · Acto {shot.act} (t=
                            {shot.timeSec}s)
                          </div>
                          <div className="font-sans text-[11px] text-slate-400">
                            {shot.shotType} — {shot.beatLabel}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px]">
                          <div className="text-sky-300">
                            {shot.focalMm}mm · {shot.apertureF}
                          </div>
                          <div className="text-slate-400">{shot.camera6D}</div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-3 w-3 rounded border border-slate-600"
                              style={{ backgroundColor: shot.colorHex }}
                            />
                            <span>
                              {shot.wavelengthNm}nm · {shot.polarity}
                            </span>
                          </div>
                          <div className="text-slate-400">{shot.directorNotes}</div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px]">
                          <div className="text-amber-300">
                            {shot.musicNote} ({shot.freq432Hz.toFixed(1)} Hz)
                          </div>
                          <div className="text-slate-400">
                            {shot.phoneme} · {shot.formantSummary}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right text-[11px]">
                          <div className="text-emerald-300">Ω={shot.omega56Q16}</div>
                          <div className="text-slate-400">Ψ={shot.psiMasterQ16}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Cadena Algebraica Completa de los 56 Componentes (33 + 8 + 15 -> 1) */}
      <section className="cristal-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Layers className="h-4 w-4 text-amber-400" />
              Mezcla Secuencial Exacta 56 → 1 (33 Leyes + 8 Herméticas + 15 Materiales)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Cada elemento entra a la misma fórmula acumulativa (Sₖ₋₁ + Xₖ)/2 + (1/12)·Sₖ₋₁·Xₖ en
              el subanillo P₃₃ hasta entregar el único escalar Ω₅₆ = {total56.omega56Q16} Q16.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['todas', 'Todas (56)'],
                ['ley_matematica', '33 Matemáticas'],
                ['ley_hermetica', '8 Herméticas'],
                ['material_fisico', '15 Materiales'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChainFilter(id)}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  chainFilter === id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="cristal-panel-inset rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-amber-300">
                  Paso S_{activeStepData.step} / 56 · p={activeStepData.prime}
                </span>
                <span className="text-slate-400 tabular-nums">
                  {activeStepData.cumulativeQ16} Q16 ({activeStepData.cumulativeDecimal})
                </span>
              </div>
              <div className="text-sm font-semibold text-white">{activeStepData.name}</div>
              <p className="text-xs leading-relaxed text-slate-300">
                {activeStepData.contributionSummary}
              </p>
              <div className="flex items-center justify-between rounded bg-slate-950 px-3 py-2 font-mono text-[11px] text-emerald-300 tabular-nums">
                <span>Fracción P₃₃: {activeStepData.cumulativeFraction}</span>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              </div>
              <div className="pt-1">
                <label htmlFor="fusion-56-slider" className="block text-[11px] text-slate-400">
                  Inspeccionar paso de mezcla (1 – 56):
                </label>
                <input
                  id="fusion-56-slider"
                  type="range"
                  min={1}
                  max={56}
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
                  <th className="px-3 py-2 font-medium">Componente (33 + 8 + 15)</th>
                  <th className="px-3 py-2 text-right font-medium">Factor</th>
                  <th className="px-3 py-2 text-right font-medium">S_k (Q16)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {filteredSteps.map((row) => (
                  <tr
                    key={row.step}
                    onClick={() => setSelectedStep(row.step)}
                    className={`cursor-pointer transition-colors ${
                      row.step === selectedStep
                        ? 'bg-amber-400/15 text-white'
                        : 'text-slate-300 hover:bg-slate-900/60'
                    }`}
                  >
                    <td className="px-3 py-1.5 text-slate-400">S{row.step}</td>
                    <td className="px-3 py-1.5 font-sans text-xs">{row.name}</td>
                    <td className="px-3 py-1.5 text-right text-sky-300">{row.factorDecimal}</td>
                    <td className="px-3 py-1.5 text-right text-amber-300">{row.cumulativeQ16}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Matriz Interactiva de los 33 Primos P_33 */}
      <section className="cristal-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Waves className="h-4 w-4 text-sky-400" />
              Anillo P₃₃: 33 Primos, Armonía 432 Hz y Formantes Vocales
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pulsa cualquier primo para audicionar su tono pitagórico 432 Hz + formante vocal y
              ver su peso dentro de Ψ_HELIX(t).
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
            <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            p={inspectedToken.prime} · {inspectedToken.glyph} ({inspectedToken.phoneme}) ·{' '}
            {inspectedToken.frequency432Hz.toFixed(1)} Hz · {inspectedToken.wavelengthNm} nm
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
                className={`rounded-lg border p-2 text-left transition-colors ${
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
    </div>
  );
};
