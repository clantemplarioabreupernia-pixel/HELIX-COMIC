import React, { useEffect, useMemo, useRef } from 'react';
import { Recipe } from '../comic.schema';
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
}

export const SintergiaCanvas: React.FC<SintergiaCanvasProps> = ({
  recipe,
  currentTime,
  tension,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});

  const enrichedBeats = useMemo(
    () => enriquecerBeatsConAtlas(recipe.vibration.beats),
    [recipe.vibration.beats],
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
  });
  liveRef.current = { recipe, currentTime, tension, isPlaying, enrichedBeats };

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
      });

      // 1. Fondo ilustrado con respiración de profundidad y gradiente de atmósfera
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
        const dx = (W - dw) * 0.5 + Math.cos(simTime * 0.25) * 10;
        const dy = (H - dh) * 0.5 + Math.sin(simTime * 0.3) * 8;
        ctx.globalAlpha = 0.72 - curTension * 0.12;
        ctx.drawImage(img, dx, dy, dw, dh);
      }

      // Baño cromático desde MaterialAtlas (colorBase / colorSecundario)
      const [r1, g1, b1] = mat.colorBase.map((c) => Math.round(c * 255));
      const [r2, g2, b2] = mat.colorSecundario.map((c) => Math.round(c * 255));
      const grad = ctx.createRadialGradient(
        W * (0.5 + Math.sin(simTime * 0.4) * 0.14),
        H * 0.42,
        W * 0.08,
        W * 0.5,
        H * 0.5,
        W * 0.72,
      );
      grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${0.14 + curTension * 0.18})`);
      grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0.58)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. Cáusticas ópticas de Cauchy en tiempo real
      ctx.globalCompositeOperation = 'screen';
      const causticLines = 9;
      for (let l = 0; l < causticLines; l++) {
        ctx.beginPath();
        const yBase = H * (0.14 + (l / causticLines) * 0.72);
        for (let x = 0; x <= W; x += 28) {
          const phase = x * 0.008 + simTime * (0.9 + l * 0.08) + l * 1.1;
          const yOff =
            Math.sin(phase) * (18 + curTension * 28) +
            Math.cos(phase * 1.7 - simTime * 0.6) * (10 + mat.refraccion * 16);
          if (x === 0) ctx.moveTo(x, yBase + yOff);
          else ctx.lineTo(x, yBase + yOff);
        }
        ctx.strokeStyle =
          l % 3 === 0
            ? `rgba(56, 189, 248, ${0.07 + mat.refraccion * 0.12})`
            : l % 3 === 1
              ? `rgba(251, 191, 36, ${0.06 + curTension * 0.12})`
              : `rgba(${r1}, ${g1}, ${b1}, ${0.08 + curTension * 0.12})`;
        ctx.lineWidth = 1.2 + mat.refraccion * 1.4;
        ctx.stroke();
      }

      // 3. Malla Viva Viscoelástica (SoA Stride-7 de TejidoVivo)
      const cols = tejido.cols;
      const rows = tejido.rows;
      const buf = tejido.buffer;
      const dispSplit = curTension * mat.refraccion * 6.5;

      for (let r = 0; r < rows; r += 2) {
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const base = (r * cols + c) * 7;
          const px = (buf[base + 0] * 0.5 + 0.5) * W;
          const py = (buf[base + 1] * 0.5 + 0.5) * H;
          if (c === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(${r1}, ${g1}, ${b1}, ${0.14 + curTension * 0.2})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();

        // Sub-banda cromática dispersada por Cauchy cuando la refracción o tensión es alta
        if (dispSplit > 1.2) {
          ctx.beginPath();
          for (let c = 0; c < cols; c += 2) {
            const base = (r * cols + c) * 7;
            const px = (buf[base + 0] * 0.5 + 0.5) * W + dispSplit;
            const py = (buf[base + 1] * 0.5 + 0.5) * H - dispSplit * 0.4;
            if (c === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.09 + curTension * 0.12})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // 4. Nodos luminosos orgánicos del tejido (esporas y destellos por stress)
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
            ? `rgba(251, 191, 36, ${0.18 + stress * 0.45})`
            : `rgba(${r1}, ${g1}, ${b1}, ${0.16 + stress * 0.4})`;
        ctx.fill();
      }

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
          <span className="font-mono uppercase tracking-wider text-sky-400">
            Tejido Sintergia · {currentBeat?.materialPrincipal.nombre ?? 'Cuarzo'}
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            Estado {currentBeat?.estado ?? 'reposo'} · Cauchy n={(
              1.5046 +
              (currentBeat?.materialPrincipal.refraccion ?? 0.2) * 0.04
            ).toFixed(4)}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium text-slate-100 drop-shadow">
          {currentBeat?.label ?? recipe.id}
        </p>
      </div>
    </div>
  );
};
