// src/engine/unifiedMediaSynthesizer.ts
// Generador Multimedia Unificado: toma EL ÚNICO RESULTADO de la ecuación de 56 componentes
// (33 Leyes Matemáticas + 8 Leyes Herméticas + 15 Materiales = Ω_56 / Ψ_HELIX(t))
// y produce directamente:
//   1. Textos (prosa literaria, prompt visual, guion técnico y directiva de escena)
//   2. Imágenes (render procedural 1280×720 modos Fusión / Ecuación Pura / Cómic 4 Viñetas + PNG + SVG determinista)
//   3. Videos (grabación real WebM 1280×720 con audio 432 Hz sincronizado)
//   4. Cinematografía (plan completo de planos, lentes Cauchy, iluminación, cámara 6D y banda sonora)

import { Beat, Recipe } from '../comic.schema';
import { PRIMITIVE_TOKENS } from '../data/runes';
import {
  PsiHelixFrameState,
  evaluatePsiHelixForRecipe,
  synthesizePsiHelixAudioWav,
} from './psiHelixMaster';
import { parseQOmegaScript, recipeToQOmega } from './qomegaParser';

export interface UnifiedTextOutput {
  title: string;
  omegaSignature: string;
  literaryProse: string;
  screenplayAction: string;
  visualPrompt: string;
  cinematographySummary: string;
  fullDocumentText: string;
}

export interface CinematographyShot {
  shotNumber: number;
  timeSec: number;
  durationSec: number;
  act: 1 | 2 | 3;
  beatLabel: string;
  shotType: string;
  focalMm: number;
  apertureF: string;
  camera6D: string;
  wavelengthNm: number;
  colorHex: string;
  rimHex: string;
  polarity: '+33 Áureo' | '−33 Sombra';
  musicNote: string;
  freq432Hz: number;
  phoneme: string;
  formantSummary: string;
  omega56Q16: number;
  psiMasterQ16: number;
  stressQ16: number;
  directorNotes: string;
}

export type UnifiedImageMode = 'fusion' | 'pura' | 'comic4';

function findBeatAt(beats: Beat[], tSec: number): Beat {
  let active = beats[0];
  for (const b of beats) {
    if (tSec >= b.t) active = b;
  }
  return active ?? { t: 0, tension: 0.2, act: 1, label: 'Escena base' };
}

/**
 * 1. TEXTOS: Genera prosa narrativa, guion técnico, prompt visual y directivas
 * a partir del resultado único Ω_56 / Ψ_HELIX(t).
 */
export function generateUnifiedTexts(
  psiState: PsiHelixFrameState,
  recipe: Recipe,
): UnifiedTextOutput {
  const beat = findBeatAt(recipe.vibration.beats, psiState.tSec);
  const {
    dominantToken,
    harmonicToken,
    fusion56,
    imagenCauchy,
    video6D,
    musica432,
    vozFormantes,
    materiaViscoQ16,
    verdadMerkle,
  } = psiState;

  const polarityDesc =
    verdadMerkle.mirrorParity > 0
      ? 'luminosidad áurea expansiva (+33)'
      : 'claroscuro abisal introspectivo (−33)';

  const tensionPct = Math.round(
    (Math.abs(psiState.psiNormalized) * 0.5 + materiaViscoQ16.material.respuestaClimax * 0.3) * 100,
  );

  const literaryProse = [
    `En el Acto ${beat.act} (t = ${psiState.tSec.toFixed(1)} s), bajo la convergencia exacta Ω₅₆ = ${fusion56.omega56Q16} (${fusion56.omega56Decimal}), la escena "${beat.label}" se materializa como un tejido vivo de ${materiaViscoQ16.material.nombre}.`,
    `La materia sintetizada —con cohesión ${materiaViscoQ16.material.cohesion.toFixed(2)} y refracción cristalina ${materiaViscoQ16.material.refraccion.toFixed(2)}— respira en sintonía con la runa regente ${dominantToken.glyph} (primo p=${dominantToken.prime}, fonema ${vozFormantes.phoneme}) y su armónico dual ${harmonicToken.glyph} (p₂=${harmonicToken.prime}).`,
    `Un haz espectral de ${imagenCauchy.wavelengthNm} nm (${imagenCauchy.hex}) atraviesa el prisma con ${polarityDesc}, mientras el acorde pitagórico en ${musica432.noteName} (${musica432.fundamentalHz.toFixed(1)} Hz) sostiene la atmósfera con envolvente Némesis ${musica432.dampingEnvelope.toFixed(3)}.`,
  ].join(' ');

  const screenplayAction = [
    `EXT./INT. ${recipe.universo.toUpperCase()} — ACTO ${beat.act} (t=${psiState.tSec.toFixed(1)}s)`,
    `CÁMARA 6D: Desplazamiento Bloch (${video6D.blochSpinor.join(', ')}), ángulo áureo Fibonacci ${video6D.fibonacciThetaRad} rad.`,
    `ACCIÓN: ${beat.label}`,
    `MATERIA Y LUZ: Dispersión Cauchy n=${imagenCauchy.nActive.toFixed(4)} (${imagenCauchy.hex} / contorno ${imagenCauchy.rimHex}), vórtice Curl (${materiaViscoQ16.curlVelocity.join(', ')}), esfuerzo σ=${materiaViscoQ16.stressQ16} Q16.`,
    `VOZ Y SONIDO: Formantes ${vozFormantes.phoneme} (F₁=${vozFormantes.f1Hz} Hz, F₂=${vozFormantes.f2Hz} Hz, apertura ${(vozFormantes.jawOpen * 100).toFixed(0)}%) sobre portadora ${musica432.fundamentalHz.toFixed(1)} Hz (${musica432.noteName}).`,
  ].join('\n');

  const visualPrompt = `Fotograma cinematográfico hiperrealista procedural, escena "${beat.label}", iluminación monocromática Cauchy ${imagenCauchy.wavelengthNm} nm (${imagenCauchy.hex}) con halo de borde ${imagenCauchy.rimHex}, dispersión subsuperficial ${(imagenCauchy.subsurfaceScatter * 100).toFixed(0)}%, materia viscoelástica unificada (rigidez ${materiaViscoQ16.material.rigidez.toFixed(2)}, refracción ${materiaViscoQ16.material.refraccion.toFixed(2)}), ${polarityDesc}, ángulo Fibonacci ${video6D.fibonacciThetaRad} rad, profundidad de campo 3D con partículas luminosas, tensión dramática ${Math.min(100, tensionPct)}%.`;

  const cinematographySummary = `Resultado único Ψ_HELIX = ${psiState.psiMasterQ16} Q16 (${verdadMerkle.godelSignature}) · 33 Leyes + 8 Herméticas + 15 Materiales = ${fusion56.omega56Fraction} (P₃₃=${fusion56.allInP33 ? 'EXACTO' : 'NORM'}) · Digest SHA-256 ${verdadMerkle.frameDigestHex.slice(0, 20)}...`;

  const fullDocumentText = [
    '====================================================================',
    `GALDR TV · ORIGEN FILM — SÍNTESIS UNIFICADA HELIX Ω_56 (${recipe.id})`,
    '33 Leyes Matemáticas + 8 Leyes Herméticas + 15 Materiales = 1 Resultado',
    '====================================================================',
    '',
    `[RESULTADO MAESTRO] ${cinematographySummary}`,
    '',
    '[1. PROSA NARRATIVA]',
    literaryProse,
    '',
    '[2. GUION TÉCNICO DE ESCENA]',
    screenplayAction,
    '',
    '[3. PROMPT VISUAL CAUCHY]',
    visualPrompt,
    '',
    '[4. SELLO DE VERDAD MERKLE]',
    `SHA-256: ${verdadMerkle.frameDigestHex}`,
    `SMT-LIBv2: ${verdadMerkle.smtVerified ? 'SAT / VERIFICADO' : 'REVISIÓN'}`,
  ].join('\n');

  return {
    title: `${recipe.id} · Acto ${beat.act}`,
    omegaSignature: `${fusion56.unifiedReactionSignature} · Ψ=${psiState.psiMasterQ16}`,
    literaryProse,
    screenplayAction,
    visualPrompt,
    cinematographySummary,
    fullDocumentText,
  };
}

function drawSingleArtworkPanel(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  width: number,
  height: number,
  psiState: PsiHelixFrameState,
  recipe: Recipe,
  animPhase: number,
  backgroundImage?: HTMLImageElement | null,
  includeHud = false,
  pureProcedural = false,
): void {
  const {
    imagenCauchy,
    video6D,
    vozFormantes,
    materiaViscoQ16,
    verdadMerkle,
    primeWeightsQ16,
    fusion56,
    dominantToken,
  } = psiState;

  const [sr, sg, sb] = imagenCauchy.rgb;
  const [rr, rg, rb] = imagenCauchy.rimRgb;
  const [mr, mg, mb] = materiaViscoQ16.material.colorBase.map((c) => Math.round(c * 255));
  const [mr2, mg2, mb2] = materiaViscoQ16.material.colorSecundario.map((c) => Math.round(c * 255));
  const mirrorSign = verdadMerkle.mirrorParity > 0 ? 1 : -1;
  const scatter = imagenCauchy.subsurfaceScatter;
  const jaw = vozFormantes.jawOpen;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, width, height);
  ctx.clip();
  ctx.translate(x0, y0);

  // Fondo luminoso atmosférico acoplado a Cauchy + 15 Materiales
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(
    0,
    `rgb(${Math.round(sr * 0.25 + 14)}, ${Math.round(sg * 0.28 + 20)}, ${Math.round(sb * 0.38 + 42)})`,
  );
  bgGrad.addColorStop(
    0.52,
    `rgb(${Math.round(mr2 * 0.45 + 18)}, ${Math.round(mg2 * 0.45 + 24)}, ${Math.round(mb2 * 0.55 + 48)})`,
  );
  bgGrad.addColorStop(
    1,
    `rgb(${Math.round(rr * 0.18 + 10)}, ${Math.round(rg * 0.18 + 14)}, ${Math.round(rb * 0.25 + 28)})`,
  );
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Capa ilustrada canónica integrada con paralaje SU(2)
  if (!pureProcedural && backgroundImage && backgroundImage.complete && backgroundImage.naturalWidth > 0) {
    const zoom = 1.04 + scatter * 0.05 + Math.sin(animPhase * 0.4) * 0.015;
    const dw = width * zoom;
    const dh = height * zoom;
    const dx = (width - dw) * 0.5 + video6D.blochSpinor[0] * 14;
    const dy = (height - dh) * 0.5 + video6D.blochSpinor[1] * 10;
    ctx.globalAlpha = 0.80;
    ctx.drawImage(backgroundImage, dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }

  // Halo espectral radial principal (Canal 1 Cauchy + Dispersión Subsuperficial)
  const cx = width * (0.5 + video6D.blochSpinor[0] * 0.14);
  const cy = height * (0.47 + video6D.blochSpinor[1] * 0.09);
  const halo = ctx.createRadialGradient(cx, cy, width * 0.02, cx, cy, width * 0.58);
  halo.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, ${pureProcedural ? 0.52 : 0.34})`);
  halo.addColorStop(0.45, `rgba(${sr}, ${sg}, ${sb}, ${pureProcedural ? 0.34 : 0.22})`);
  halo.addColorStop(1, 'rgba(10, 16, 32, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'screen';

  // Rayos crepusculares Fibonacci acoplados al ángulo áureo θ_k
  const rayCount = 20;
  for (let i = 0; i < rayCount; i++) {
    const ang =
      video6D.fibonacciThetaRad + (i / rayCount) * Math.PI * 2 + animPhase * 0.08 * mirrorSign;
    const len = width * (0.45 + (i % 3) * 0.14);
    const x2 = cx + Math.cos(ang) * len;
    const y2 = cy + Math.sin(ang) * len * 0.72;
    const rayGrad = ctx.createLinearGradient(cx, cy, x2, y2);
    rayGrad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, ${pureProcedural ? 0.26 : 0.18})`);
    rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = rayGrad;
    ctx.lineWidth = (width / 1280) * (2.0 + (i % 4) * 1.6);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Corrientes de fluido incompresibles Curl 3D + Dispersión Cauchy RGB
  const ribbonCount = 12;
  const dispPx = (width / 1280) * (3.5 + materiaViscoQ16.material.refraccion * 9);
  for (let r = 0; r < ribbonCount; r++) {
    const baseY = height * (0.14 + (r / ribbonCount) * 0.72);
    const amp = (height / 720) * (22 + jaw * 56 + materiaViscoQ16.material.respuestaViento * 24);
    for (let ch = 0; ch < 3; ch++) {
      ctx.beginPath();
      const shiftY = (ch - 1) * dispPx * 0.5;
      const stepX = Math.max(12, Math.round(width / 48));
      for (let x = 0; x <= width; x += stepX) {
        const u = x / width;
        const phase =
          u * 7.5 +
          animPhase * (0.85 + r * 0.09) * mirrorSign +
          video6D.fibonacciThetaRad +
          r * 0.75;
        const y =
          baseY +
          shiftY +
          Math.sin(phase) * amp +
          Math.cos(phase * 1.618 + materiaViscoQ16.curlVelocity[0] * 3) * (amp * 0.42);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const alpha = pureProcedural ? 0.30 : 0.20;
      ctx.strokeStyle =
        ch === 0
          ? `rgba(${rr}, ${Math.round(rg * 0.7)}, ${Math.round(rb * 0.5)}, ${alpha})`
          : ch === 1
            ? `rgba(${sr}, ${sg}, ${sb}, ${alpha + 0.04})`
            : `rgba(${mr}, ${mg}, ${Math.min(255, mb + 75)}, ${alpha})`;
      ctx.lineWidth = (width / 1280) * (1.4 + materiaViscoQ16.material.cohesion * 1.2);
      ctx.stroke();
    }
  }

  // Anillos Helmholtz-Bessel y constelación de los 33 Primos P_33
  const ringRadii = [0.065, 0.11, 0.165, 0.225].map((f) => width * f);
  for (let i = 0; i < ringRadii.length; i++) {
    const rad = ringRadii[i] * (1 + jaw * 0.28 + Math.sin(animPhase * 0.7 + i) * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.strokeStyle =
      i % 2 === 0 ? `rgba(${sr}, ${sg}, ${sb}, 0.36)` : `rgba(${rr}, ${rg}, ${rb}, 0.32)`;
    ctx.lineWidth = Math.max(1, width / 960);
    ctx.stroke();
  }

  let maxW = 1;
  for (let i = 0; i < primeWeightsQ16.length; i++) {
    const a = Math.abs(primeWeightsQ16[i]);
    if (a > maxW) maxW = a;
  }

  const pts: Array<{ x: number; y: number; color: string; ratio: number; isDom: boolean }> = [];
  for (let i = 0; i < PRIMITIVE_TOKENS.length; i++) {
    const tok = PRIMITIVE_TOKENS[i];
    const ratio = Math.abs(primeWeightsQ16[i] ?? 0) / maxW;
    const theta = tok.fibonacciThetaRad + animPhase * 0.14 * mirrorSign;
    const rad =
      (width * 0.045 + Math.sqrt((i + 1) / 33) * Math.min(width, height) * 0.36) *
      (0.92 + ratio * 0.16);
    const px = cx + Math.cos(theta) * rad * 1.12;
    const py = cy + Math.sin(theta) * rad * 0.84;
    pts.push({ x: px, y: py, color: tok.colorHex, ratio, isDom: tok.prime === dominantToken.prime });
  }

  // Enlaces geodésicos entre nodos vecinos P_33
  ctx.lineWidth = Math.max(0.8, width / 1280);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 5) % pts.length];
    ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${0.14 + a.ratio * 0.22})`;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (const p of pts) {
    const rNode = (width / 1280) * (p.isDom ? 9.5 : 3.2 + p.ratio * 5.0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rNode, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    if (p.isDom) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, (width / 1280) * 19, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, 0.85)`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Prisma Cristal Central SU(2)
  const facets = 8;
  const prismR =
    (width / 1280) * (58 + jaw * 42) * (1 + Math.abs(psiState.psiNormalized) * 0.12);
  ctx.beginPath();
  for (let f = 0; f <= facets; f++) {
    const a =
      (f / facets) * Math.PI * 2 + animPhase * 0.35 * mirrorSign + video6D.blochSpinor[2] * 0.4;
    const rMod = prismR * (f % 2 === 0 ? 1.0 : 0.76);
    const vx = cx + Math.cos(a) * rMod;
    const vy = cy + Math.sin(a) * rMod;
    if (f === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  const prismGrad = ctx.createLinearGradient(cx - prismR, cy - prismR, cx + prismR, cy + prismR);
  prismGrad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.68)`);
  prismGrad.addColorStop(0.5, `rgba(${sr}, ${sg}, ${sb}, 0.42)`);
  prismGrad.addColorStop(1, `rgba(${mr}, ${mg}, ${mb}, 0.54)`);
  ctx.fillStyle = prismGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Trazo vocal Φ_voz en el horizonte inferior
  const wf = vozFormantes.waveform32;
  ctx.beginPath();
  for (let s = 0; s < wf.length; s++) {
    const wx = width * 0.14 + (s / (wf.length - 1)) * (width * 0.72);
    const wy = height * 0.84 + wf[s] * (height / 720) * (24 + jaw * 42);
    if (s === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, 0.65)`;
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.globalCompositeOperation = 'source-over';

  // Viñeta cinemática suave
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.34,
    width * 0.5,
    height * 0.5,
    width * 0.78,
  );
  vig.addColorStop(0, 'rgba(4, 6, 13, 0)');
  vig.addColorStop(1, 'rgba(4, 6, 13, 0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  if (includeHud) {
    const beat = findBeatAt(recipe.vibration.beats, psiState.tSec);
    const barH = Math.max(46, Math.round(height * 0.13));
    const hudGrad = ctx.createLinearGradient(0, height - barH * 1.4, 0, height);
    hudGrad.addColorStop(0, 'rgba(4, 6, 13, 0)');
    hudGrad.addColorStop(1, 'rgba(4, 6, 13, 0.84)');
    ctx.fillStyle = hudGrad;
    ctx.fillRect(0, height - barH * 1.4, width, barH * 1.4);

    const fontMain = Math.max(12, Math.round((width / 1280) * 18));
    const fontSub = Math.max(10, Math.round((width / 1280) * 12));
    const padX = Math.max(16, Math.round(width * 0.028));
    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    ctx.font = `600 ${fontMain}px system-ui, sans-serif`;
    ctx.fillText(beat.label, padX, height - Math.round(fontSub * 2.5));
    ctx.fillStyle = 'rgba(251, 191, 36, 0.95)';
    ctx.font = `${fontSub}px ui-monospace, monospace`;
    ctx.fillText(
      `Ω₅₆=${fusion56.omega56Q16} Q16 · Ψ=${psiState.psiMasterQ16} · λ=${imagenCauchy.wavelengthNm}nm · ${psiState.musica432.fundamentalHz.toFixed(1)}Hz · p=${dominantToken.prime} (${vozFormantes.phoneme})`,
      padX,
      height - Math.round(fontSub * 1.0),
    );
  }

  ctx.restore();
}

/**
 * 2. IMÁGENES: Renderiza un fotograma procedural (o página de cómic de 4 viñetas)
 * 100% conducido por Ψ_HELIX(t) / Ω_56 sobre Canvas 2D.
 */
export function renderUnifiedArtworkFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  psiState: PsiHelixFrameState,
  recipe: Recipe,
  animPhase = 0,
  backgroundImage?: HTMLImageElement | null,
  includeHud = false,
  mode: UnifiedImageMode = 'fusion',
  bgImagesMap?: Record<string, HTMLImageElement>,
): void {
  if (mode === 'comic4') {
    ctx.save();
    ctx.fillStyle = '#04060d';
    ctx.fillRect(0, 0, width, height);

    const pad = 14;
    const cellW = Math.floor((width - pad * 3) / 2);
    const cellH = Math.floor((height - pad * 3) / 2);
    const totalDur = Math.max(4, recipe.vibration.durationMs / 1000);
    const times = [
      psiState.tSec,
      (psiState.tSec + totalDur * 0.25) % totalDur,
      (psiState.tSec + totalDur * 0.52) % totalDur,
      (psiState.tSec + totalDur * 0.78) % totalDur,
    ];

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = pad + col * (cellW + pad);
      const y = pad + row * (cellH + pad);
      const panelPsi = i === 0 ? psiState : evaluatePsiHelixForRecipe(recipe, times[i]);
      let panelBg = backgroundImage ?? null;
      if (bgImagesMap) {
        const beat = findBeatAt(recipe.vibration.beats, times[i]);
        const keys = Object.keys(bgImagesMap);
        const lowerBeat = beat.label.toLowerCase();
        const matchKey =
          lowerBeat.includes('sindri') || lowerBeat.includes('forja') || lowerBeat.includes('oro')
            ? keys.find((k) => k.includes('sindri'))
            : beat.act === 3 || lowerBeat.includes('galdr') || lowerBeat.includes('noticiero')
              ? keys.find((k) => k.includes('galdr_tv') || k.includes('studio'))
              : beat.act === 2 || lowerBeat.includes('runa') || lowerBeat.includes('cauchy')
                ? keys.find((k) => k.includes('runes'))
                : keys.find((k) => k.includes('yggdrasil'));
        panelBg = (matchKey ? bgImagesMap[matchKey] : panelBg) ?? null;
      }
      drawSingleArtworkPanel(
        ctx,
        x,
        y,
        cellW,
        cellH,
        panelPsi,
        recipe,
        animPhase + i * 0.9,
        panelBg,
        true,
        false,
      );
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cellW, cellH);
    }
    ctx.restore();
    return;
  }

  drawSingleArtworkPanel(
    ctx,
    0,
    0,
    width,
    height,
    psiState,
    recipe,
    animPhase,
    backgroundImage,
    includeHud,
    mode === 'pura',
  );
}

/**
 * Genera una imagen vectorial SVG 100% determinista (portada.svg) desde el resultado único Ω_56.
 * Funciona idénticamente en Node.js y navegador para garantizar paridad SHA-256 bit a bit.
 */
export function generateUnifiedSvgPoster(
  psiState: PsiHelixFrameState,
  title: string,
): string {
  const w = 1280;
  const h = 720;
  const cx = Math.round(w * (0.5 + psiState.video6D.blochSpinor[0] * 0.12));
  const cy = Math.round(h * (0.46 + psiState.video6D.blochSpinor[1] * 0.08));
  const primary = psiState.imagenCauchy.hex;
  const rim = psiState.imagenCauchy.rimHex;

  const rays: string[] = [];
  for (let i = 0; i < 16; i++) {
    const ang = psiState.video6D.fibonacciThetaRad + (i / 16) * Math.PI * 2;
    const x2 = Math.round(cx + Math.cos(ang) * 560);
    const y2 = Math.round(cy + Math.sin(ang) * 400);
    rays.push(
      `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${rim}" stroke-opacity="0.24" stroke-width="${1.5 + (i % 3)}"/>`,
    );
  }

  const nodes: string[] = [];
  for (let i = 0; i < PRIMITIVE_TOKENS.length; i++) {
    const tok = PRIMITIVE_TOKENS[i];
    const rad = 60 + Math.sqrt((i + 1) / 33) * 260;
    const x = Math.round(cx + Math.cos(tok.fibonacciThetaRad) * rad * 1.12);
    const y = Math.round(cy + Math.sin(tok.fibonacciThetaRad) * rad * 0.84);
    const isDom = tok.prime === psiState.dominantToken.prime;
    nodes.push(
      `<circle cx="${x}" cy="${y}" r="${isDom ? 10 : 4}" fill="${tok.colorHex}" fill-opacity="${isDom ? '0.95' : '0.8'}"/>`,
    );
  }

  const prismPts: string[] = [];
  const prismR = 68 + Math.round(psiState.vozFormantes.jawOpen * 42);
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2;
    const r = prismR * (f % 2 === 0 ? 1 : 0.76);
    prismPts.push(`${Math.round(cx + Math.cos(a) * r)},${Math.round(cy + Math.sin(a) * r)}`);
  }

  const safeTitle = title.replace(/[<>&"]/g, '');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`,
    `<defs>`,
    `<radialGradient id="psiGlow" cx="50%" cy="46%" r="60%">`,
    `<stop offset="0%" stop-color="${rim}" stop-opacity="0.55"/>`,
    `<stop offset="45%" stop-color="${primary}" stop-opacity="0.28"/>`,
    `<stop offset="100%" stop-color="#060913" stop-opacity="1"/>`,
    `</radialGradient>`,
    `</defs>`,
    `<rect width="${w}" height="${h}" fill="#060913"/>`,
    `<rect width="${w}" height="${h}" fill="url(#psiGlow)"/>`,
    ...rays,
    `<circle cx="${cx}" cy="${cy}" r="110" fill="none" stroke="${primary}" stroke-opacity="0.45" stroke-width="1.5"/>`,
    `<circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${rim}" stroke-opacity="0.35" stroke-width="1.2"/>`,
    `<circle cx="${cx}" cy="${cy}" r="265" fill="none" stroke="${primary}" stroke-opacity="0.28" stroke-width="1.2"/>`,
    ...nodes,
    `<polygon points="${prismPts.join(' ')}" fill="${primary}" fill-opacity="0.42" stroke="#f8fafc" stroke-opacity="0.75" stroke-width="2"/>`,
    `<text x="42" y="654" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="22" font-weight="700">${safeTitle}</text>`,
    `<text x="42" y="684" fill="#fbbf24" font-family="monospace" font-size="14">Omega56=${psiState.fusion56.omega56Q16} Q16 | Psi=${psiState.psiMasterQ16} | lambda=${psiState.imagenCauchy.wavelengthNm}nm | ${psiState.musica432.fundamentalHz.toFixed(1)}Hz | p=${psiState.dominantToken.prime}</text>`,
    `</svg>`,
  ].join('\n');
}

/**
 * 3. CINEMATOGRAFÍA: Planificación completa plano por plano derivada directamente
 * de la ecuación unificada Ω_56 / Ψ_HELIX(t) sobre toda la obra.
 */
export function generateUnifiedCinematographyPlan(recipe: Recipe): CinematographyShot[] {
  const beats = recipe.vibration.beats;
  const durationTotalSec = Math.max(1, recipe.vibration.durationMs / 1000);
  const shots: CinematographyShot[] = [];

  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const nextT = i < beats.length - 1 ? beats[i + 1].t : durationTotalSec;
    const dur = Math.max(1, nextT - b.t);
    const psi = evaluatePsiHelixForRecipe(recipe, b.t);

    const shotType =
      b.tension >= 0.8
        ? 'Primer Plano Prismático SU(2)'
        : b.tension >= 0.5
          ? 'Plano Medio Viscoelástico'
          : b.act === 1
            ? 'Gran Plano General Fibonacci'
            : 'Plano Conjunto de Resonancia';

    const focalMm = Math.round(24 + b.tension * 61 + (psi.imagenCauchy.nActive - 1.45) * 40);
    const apertureVal = (1.4 + (1 - b.tension) * 2.6).toFixed(1);

    shots.push({
      shotNumber: i + 1,
      timeSec: b.t,
      durationSec: Number(dur.toFixed(1)),
      act: b.act,
      beatLabel: b.label,
      shotType,
      focalMm,
      apertureF: `f/${apertureVal}`,
      camera6D: `Bloch(${psi.video6D.blochSpinor.join(', ')}) · θ=${psi.video6D.fibonacciThetaRad}rad`,
      wavelengthNm: psi.imagenCauchy.wavelengthNm,
      colorHex: psi.imagenCauchy.hex,
      rimHex: psi.imagenCauchy.rimHex,
      polarity: psi.verdadMerkle.mirrorParity > 0 ? '+33 Áureo' : '−33 Sombra',
      musicNote: psi.musica432.noteName,
      freq432Hz: psi.musica432.fundamentalHz,
      phoneme: `${psi.vozFormantes.glyph} ${psi.vozFormantes.phoneme}`,
      formantSummary: `F₁=${psi.vozFormantes.f1Hz} / F₂=${psi.vozFormantes.f2Hz} Hz`,
      omega56Q16: psi.fusion56.omega56Q16,
      psiMasterQ16: psi.psiMasterQ16,
      stressQ16: psi.materiaViscoQ16.stressQ16,
      directorNotes: `${psi.materiaViscoQ16.material.nombre} · SSS ${(psi.imagenCauchy.subsurfaceScatter * 100).toFixed(0)}% · Curl (${psi.materiaViscoQ16.curlVelocity.join(', ')})`,
    });
  }

  return shots;
}

export interface RecordedUnifiedVideo {
  blob: Blob;
  url: string;
  mimeType: string;
  filename: string;
  durationSec: number;
}

/**
 * 4. VIDEOS: Renderiza un clip de video real 1280×720 (.webm) con pista de audio 432 Hz
 * sintetizada desde el resultado único Ψ_HELIX(t) en tiempo real.
 */
export async function recordUnifiedVideoClip(
  recipe: Recipe,
  startSec: number,
  durationClipSec = 5,
  onProgress?: (pct: number) => void,
): Promise<RecordedUnifiedVideo> {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Este navegador no soporta grabación MediaRecorder para exportar video.');
  }

  const safeDur = Math.max(2, Math.min(10, durationClipSec));
  const width = 1280;
  const height = 720;
  const fps = 30;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto Canvas 2D para generar video.');
  }

  const beat = findBeatAt(recipe.vibration.beats, startSec);
  const { resolveSceneForRecipeBeat } = await import('../motor/storybookAssets');
  const asset = resolveSceneForRecipeBeat(recipe.id, recipe.universo, beat.label, beat.act);
  const bgImg = new Image();
  bgImg.crossOrigin = 'anonymous';
  bgImg.src = asset.imageUrl;
  await new Promise<void>((resolve) => {
    if (bgImg.complete) {
      resolve();
      return;
    }
    const timer = window.setTimeout(resolve, 600);
    bgImg.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    bgImg.onerror = () => {
      window.clearTimeout(timer);
      resolve();
    };
  });

  const parsed = parseQOmegaScript(recipeToQOmega(recipe));
  const wavBytes = synthesizePsiHelixAudioWav(parsed, safeDur, 22050);

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let audioSource: AudioBufferSourceNode | null = null;

  const stream = canvas.captureStream(fps);
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const wavBuf = new ArrayBuffer(wavBytes.byteLength);
      new Uint8Array(wavBuf).set(wavBytes);
      const decoded = await audioCtx.decodeAudioData(wavBuf);
      audioDest = audioCtx.createMediaStreamDestination();
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = decoded;
      audioSource.connect(audioDest);
      const track = audioDest.stream.getAudioTracks()[0];
      if (track) stream.addTrack(track);
    }
  } catch {
    // Continuar con video limpio si audio está bloqueado
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const totalStorySec = Math.max(1, recipe.vibration.durationMs / 1000);
  const startWallMs = performance.now();

  return new Promise<RecordedUnifiedVideo>((resolve, reject) => {
    let rafId = 0;
    let stopped = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      try {
        audioSource?.stop();
        audioSource?.disconnect();
        if (audioCtx && audioCtx.state !== 'closed') {
          void audioCtx.close();
        }
      } catch {
        // Ignorar cierre limpio
      }
    };

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Error durante la codificación de video WebM.'));
    };

    recorder.onstop = () => {
      cleanup();
      const finalMime = recorder.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalMime });
      const url = URL.createObjectURL(blob);
      const slug = recipe.id.replace(/[^a-zA-Z0-9._-]/g, '-');
      onProgress?.(100);
      resolve({
        blob,
        url,
        mimeType: finalMime,
        filename: `${slug}-psi-helix-${Math.round(startSec)}s.webm`,
        durationSec: safeDur,
      });
    };

    recorder.start(150);
    audioSource?.start();

    const tick = (nowMs: number) => {
      const elapsedSec = (nowMs - startWallMs) / 1000;
      const pct = Math.min(99, Math.round((elapsedSec / safeDur) * 100));
      onProgress?.(pct);

      const storyT = Math.min(totalStorySec, startSec + elapsedSec * 6);
      const psi = evaluatePsiHelixForRecipe(recipe, storyT);
      renderUnifiedArtworkFrame(ctx, width, height, psi, recipe, elapsedSec * 1.4, bgImg, true, 'fusion');

      if (elapsedSec >= safeDur) {
        if (!stopped) {
          stopped = true;
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
