import React, { useEffect, useMemo, useRef } from 'react';
import { Recipe } from '../comic.schema';
import { evaluatePsiHelixForRecipe, PsiHelixFrameState } from '../engine/psiHelixMaster';
import { TejidoVivo } from '../engine/TejidoVivo';
import { resolveSceneForRecipeBeat, STORYBOOK_ASSETS } from '../motor/storybookAssets';
import {
  enriquecerBeatsConAtlas,
  obtenerParametrosFisicosMaterial,
} from '../tejido.atlas';

interface SintergiaCanvasProps {
  recipe: Recipe;
  currentTime: number;
  tension: number;
  isPlaying: boolean;
  psiState?: PsiHelixFrameState;
}

export const SintergiaCanvas: React.FC<SintergiaCanvasProps> = ({
  recipe,
  currentTime,
  tension,
  isPlaying,
  psiState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});

  const enrichedBeats = useMemo(
    () => enriquecerBeatsConAtlas(recipe.vibration.beats),
    [recipe.vibration.beats],
  );

  const resolvedPsi = useMemo(
    () => psiState ?? evaluatePsiHelixForRecipe(recipe, currentTime),
    [psiState, recipe, currentTime],
  );

  const tejidoRef = useRef<TejidoVivo | null>(null);
  const seedRef = useRef<number>(-1);
  if (seedRef.current !== recipe.mentalism.seed || !tejidoRef.current) {
    seedRef.current = recipe.mentalism.seed;
    tejidoRef.current = new TejidoVivo(recipe.mentalism.seed, 56, 32);
  }

  const liveRef = useRef({
    recipe,
    currentTime,
    tension,
    isPlaying,
    enrichedBeats,
    psi: resolvedPsi,
  });
  liveRef.current = {
    recipe,
    currentTime,
    tension,
    isPlaying,
    enrichedBeats,
    psi: resolvedPsi,
  };

  useEffect(() => {
    Object.values(STORYBOOK_ASSETS).forEach((entry) => {
      if (!imagesRef.current[entry.imageUrl]) {
        const img = new Image();
        img.src = entry.imageUrl;
        imagesRef.current[entry.imageUrl] = img;
      }
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      rafId = requestAnimationFrame(drawFrame);

      const {
        recipe: curRecipe,
        currentTime: curT,
        tension: curTension,
        isPlaying: playing,
        enrichedBeats: beats,
        psi,
      } = liveRef.current;
      const tejido = tejidoRef.current;
      if (!tejido) return;

      const W = canvas.width;
      const H = canvas.height;
      const wallSec = prefersReducedMotion ? 0 : (nowMs - startMs) * 0.001;
      const simTime = curT + wallSec * (playing ? 0.35 : 0.16);

      // Resolver beat y material físico del Atlas de Materia
      let activeBeat = beats[0];
      for (const b of beats) {
        if (curT >= b.t) activeBeat = b;
      }
      const mat = obtenerParametrosFisicosMaterial(
        activeBeat,
        curTension,
        curRecipe.rhythm.dissipationK,
      );

      tejido.evaluateAt({
        tSec: simTime,
        dtSec: 1 / 60,
        tension: curTension,
        dissipationK: curRecipe.rhythm.dissipationK,
        material: mat,
        psiState: psi,
      });

      // 1. Fondo ilustrado con respiración de profundidad y gradiente espectral Ψ_HELIX
      ctx.save();
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, W, H);

      const asset = resolveSceneForRecipeBeat(
        curRecipe.id,
        curRecipe.universo,
        activeBeat.label,
        activeBeat.act,
      );
      const img = imagesRef.current[asset.imageUrl];
      if (img && img.complete && img.naturalWidth > 0) {
        const zoom = 1.04 + Math.sin(simTime * 0.35) * 0.025 + curTension * 0.04;
        const dw = W * zoom;
        const dh = H * zoom;
        const dx = (W - dw) * 0.5 + Math.cos(simTime * 0.25 + psi.video6D.fibonacciVec[0]) * 10;
        const dy = (H - dh) * 0.5 + Math.sin(simTime * 0.3 + psi.video6D.fibonacciVec[1]) * 8;
        ctx.globalAlpha = 0.72 - curTension * 0.12;
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      // Baño cromático fusionando MaterialAtlas y Canal 1 Cauchy λ_k
      const [sr, sg, sb] = psi.imagenCauchy.rgb;
      const [rr, rg, rb] = psi.imagenCauchy.rimRgb;
      const [r1, g1, b1] = mat.colorBase.map((c) => Math.round(c * 255));
      const [r2, g2, b2] = mat.colorSecundario.map((c) => Math.round(c * 255));

      const grad = ctx.createRadialGradient(
        W * (0.5 + psi.video6D.blochSpinor[0] * 0.16),
        H * (0.42 + psi.video6D.blochSpinor[1] * 0.08),
        W * 0.08,
        W * 0.5,
        H * 0.5,
        W * 0.75,
      );
      grad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${0.18 + curTension * 0.16})`);
      grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0.60)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. Anillos estacionarios Helmholtz-Bessel y ángulo áureo Fibonacci
      ctx.globalCompositeOperation = 'screen';
      const centerX = W * (0.5 + psi.video6D.blochSpinor[0] * 0.12);
      const centerY = H * (0.45 + psi.video6D.blochSpinor[1] * 0.08);
      for (let ring = 1; ring <= 4; ring++) {
        const radius = (42 + ring * 58) * (1 + curTension * 0.2 + psi.vozFormantes.jawOpen * 0.35);
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          ring % 2 === 0
            ? `rgba(${rr}, ${rg}, ${rb}, ${0.09 + curTension * 0.11})`
            : `rgba(${sr}, ${sg}, ${sb}, ${0.08 + psi.imagenCauchy.subsurfaceScatter * 0.1})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // 3. Cáusticas ópticas de Cauchy en tiempo real
      const causticLines = 9;
      for (let l = 0; l < causticLines; l++) {
        ctx.beginPath();
        const yBase = H * (0.14 + (l / causticLines) * 0.72);
        for (let x = 0; x <= W; x += 28) {
          const phase = x * 0.008 + simTime * (0.9 + l * 0.08) + psi.video6D.fibonacciThetaRad * 0.4 + l * 1.1;
          const yOff =
            Math.sin(phase) * (18 + curTension * 28) +
            Math.cos(phase * 1.7 - simTime * 0.6) * (10 + mat.refraccion * 16);
          if (x === 0) ctx.moveTo(x, yBase + yOff);
          else ctx.lineTo(x, yBase + yOff);
        }
        ctx.strokeStyle =
          l % 3 === 0
            ? `rgba(${rr}, ${rg}, ${rb}, ${0.08 + mat.refraccion * 0.12})`
            : l % 3 === 1
              ? `rgba(${sr}, ${sg}, ${sb}, ${0.07 + curTension * 0.12})`
              : `rgba(${r1}, ${g1}, ${b1}, ${0.08 + curTension * 0.12})`;
        ctx.lineWidth = 1.2 + mat.refraccion * 1.4;
        ctx.stroke();
      }

      // 4. Malla Viva Viscoelástica (SoA Stride-7 de TejidoVivo acoplado a Curl 3D)
      const cols = tejido.cols;
      const rows = tejido.rows;
      const buf = tejido.buffer;
      const dispSplit = curTension * mat.refraccion * 7.2;

      for (let r = 0; r < rows; r += 2) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const base = (r * cols + c) * 7;
          const px = (buf[base + 0] * 0.5 + 0.5) * W;
          const py = (buf[base + 1] * 0.5 + 0.5) * H;
          if (c === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${0.15 + curTension * 0.22})`;
        ctx.lineWidth = 1.05;
        ctx.stroke();

        // Sub-banda cromática dispersada por Cauchy
        if (dispSplit > 1.1) {
          ctx.beginPath();
          for (let c = 0; c < cols; c += 2) {
            const base = (r * cols + c) * 7;
            const px = (buf[base + 0] * 0.5 + 0.5) * W + dispSplit;
            const py = (buf[base + 1] * 0.5 + 0.5) * H - dispSplit * 0.4;
            if (c === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${0.1 + curTension * 0.14})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      // 5. Nodos luminosos orgánicos del tejido
      for (let i = 0; i < tejido.count; i += 5) {
        const base = i * 7;
        const px = (buf[base + 0] * 0.5 + 0.5) * W;
        const py = (buf[base + 1] * 0.5 + 0.5) * H;
        const stress = buf[base + 6];
        if (stress < 0.16) continue;
        const radius = 1.4 + stress * (3.2 + curTension * 3.0);
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle =
          i % 10 === 0
            ? `rgba(${rr}, ${rg}, ${rb}, ${0.2 + stress * 0.45})`
            : `rgba(${sr}, ${sg}, ${sb}, ${0.18 + stress * 0.42})`;
        ctx.fill();
      }

      // 6. Trazo armónico del Canal 4 (Voces & Formantes Φ_voz) sobre la línea de horizonte
      const wf = psi.vozFormantes.waveform32;
      ctx.beginPath();
      const waveY = H * 0.78;
      for (let s = 0; s < wf.length; s++) {
        const wx = W * 0.15 + (s / (wf.length - 1)) * (W * 0.70);
        const wy = waveY + wf[s] * (26 + curTension * 34);
        if (s === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${0.32 + curTension * 0.35})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.globalCompositeOperation = 'source-over';

      // Viñeta cinemática
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.25, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, 'rgba(6, 9, 19, 0)');
      vig.addColorStop(1, 'rgba(6, 9, 19, 0.78)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const currentBeat = useMemo(() => {
    let active = enrichedBeats[0];
    for (const b of enrichedBeats) {
      if (currentTime >= b.t) active = b;
    }
    return active;
  }, [enrichedBeats, currentTime]);

  return (
    <div className="cristal-panel relative overflow-hidden rounded-xl">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="block aspect-video w-full bg-[#060913]"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent px-5 pt-10 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
          <span className="font-mono tracking-wide text-sky-300">
            Ψ_HELIX · {currentBeat?.materialPrincipal.nombre ?? 'Cuarzo'} · p={resolvedPsi.dominantToken.prime} ({resolvedPsi.vozFormantes.phoneme})
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            λ={resolvedPsi.imagenCauchy.wavelengthNm} nm · n={resolvedPsi.imagenCauchy.nActive.toFixed(4)} · {resolvedPsi.musica432.fundamentalHz.toFixed(1)} Hz · σ={resolvedPsi.materiaViscoQ16.stressQ16}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium text-slate-100 drop-shadow">
          {currentBeat?.label ?? recipe.id}
        </p>
      </div>
    </div>
  );
};
