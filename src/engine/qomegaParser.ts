import { ComicCue, ParsedQOmegaRecipe } from './types';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function tokenizeLine(line: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quoteChar: '"' | "'" | null = null;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoteChar) {
      if (ch === quoteChar) {
        quoteChar = null;
        tokens.push(current);
        current = '';
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      quoteChar = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

const VALID_SCENE_KEYS = new Set<ComicCue['sceneKey']>([
  'caperucita_bosque',
  'caperucita_lobo',
  'observatorio_leyes',
  'teatro_escenario',
]);

/**
 * Parsea un guion declarativo `.qomega` de forma 100% determinista.
 */
export function parseQOmegaScript(script: string): ParsedQOmegaRecipe {
  const rawLines = script.split(/\r?\n/);
  const errors: string[] = [];

  let title = 'Cristal Cómics — Sin Título';
  let author = 'Javier Alberto Abreu Molina';
  let fps = 60;
  let width = 1280;
  let height = 720;
  let duracionSeg = 300;
  let framesTotales = 400;
  let selloResonancia = '56073372';
  let harmonicBaseHz = 432;
  let polarityContrast = 0.78;
  const cues: ComicCue[] = [];

  rawLines.forEach((rawLine, index) => {
    const lineNum = index + 1;
    const stripped = rawLine.split('#')[0].split('//')[0].trim();
    if (!stripped) return;

    const tokens = tokenizeLine(stripped);
    if (tokens.length === 0) return;

    const cmd = tokens[0].toUpperCase();
    const args = tokens.slice(1);

    switch (cmd) {
      case 'TITULO':
      case 'TITLE': {
        title = unquote(args.join(' ')) || title;
        break;
      }
      case 'AUTOR':
      case 'AUTHOR': {
        author = unquote(args.join(' ')) || author;
        break;
      }
      case 'LIENZO':
      case 'CANVAS': {
        const w = Number(args[0]);
        const h = Number(args[1]);
        const f = Number(args[2] ?? fps);
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 320 || h < 240) {
          errors.push(`L${lineNum}: dimensiones LIENZO inválidas.`);
        } else {
          width = Math.round(w);
          height = Math.round(h);
        }
        if (Number.isFinite(f) && (f === 24 || f === 30 || f === 60)) {
          fps = f;
        } else if (args[2] !== undefined) {
          errors.push(`L${lineNum}: FPS debe ser 24, 30 o 60.`);
        }
        break;
      }
      case 'DURACION':
      case 'DURATION': {
        const sec = Number(args[0]);
        const frames = Number(args[1] ?? framesTotales);
        if (!Number.isFinite(sec) || sec <= 0 || sec > 3600) {
          errors.push(`L${lineNum}: DURACION fuera de (0..3600] s.`);
        } else {
          duracionSeg = Math.round(sec);
        }
        if (!Number.isFinite(frames) || frames < 1 || frames > 20000) {
          errors.push(`L${lineNum}: framesTotales fuera de [1..20000].`);
        } else {
          framesTotales = Math.round(frames);
        }
        break;
      }
      case 'SELLO':
      case 'RESONANCIA': {
        const seal = unquote(args[0] ?? '').replace(/[^0-9A-Za-z_-]/g, '');
        if (!seal) {
          errors.push(`L${lineNum}: SELLO requiere código alfanumérico.`);
        } else {
          selloResonancia = seal;
        }
        break;
      }
      case 'ARMONIA':
      case 'VIBRACION': {
        const hz = Number(args[0]);
        const contrast = Number(args[1] ?? polarityContrast);
        if (!Number.isFinite(hz) || hz < 20 || hz > 2000) {
          errors.push(`L${lineNum}: frecuencia armónica fuera de [20..2000] Hz.`);
        } else {
          harmonicBaseHz = hz;
        }
        if (Number.isFinite(contrast)) {
          polarityContrast = clamp(contrast, 0.1, 1.0);
        }
        break;
      }
      case 'CUE':
      case 'VINETA': {
        // CUE <id> <startSec> <endSec> <sceneKey> <speaker> <text> [yawDeg] [polarity] [hz] [facets]
        if (args.length < 6) {
          errors.push(`L${lineNum}: CUE requiere <id> <inicio> <fin> <escena> <voz> <texto>.`);
          break;
        }
        const id = args[0];
        const startSec = Number(args[1]);
        const endSec = Number(args[2]);
        const rawScene = args[3] as ComicCue['sceneKey'];
        const sceneKey: ComicCue['sceneKey'] = VALID_SCENE_KEYS.has(rawScene)
          ? rawScene
          : 'caperucita_bosque';
        const speaker = unquote(args[4]);
        const text = unquote(args[5]);
        const yawDeg = Number(args[6] ?? (cues.length % 2 === 0 ? -12 : 12));
        const polarity = Number(args[7] ?? (cues.length % 2 === 0 ? 0.45 : -0.35));
        const hz = Number(args[8] ?? harmonicBaseHz + cues.length * 24);
        const facets = Number(args[9] ?? 6 + (cues.length % 4) * 2);

        if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec || startSec < 0) {
          errors.push(`L${lineNum}: intervalo temporal inválido en CUE ${id}.`);
          break;
        }

        cues.push({
          id,
          title: `${speaker} · ${id}`,
          speaker,
          text,
          startSec,
          endSec,
          sceneKey,
          cameraZ: 5.2 - (cues.length % 3) * 0.45,
          cameraYawDeg: Number.isFinite(yawDeg) ? yawDeg : 0,
          polarityBalance: clamp(Number.isFinite(polarity) ? polarity : 0, -1, 1),
          harmonicHz: clamp(Number.isFinite(hz) ? hz : harmonicBaseHz, 60, 1200),
          crystalFacetCount: Math.max(4, Math.min(24, Math.round(Number.isFinite(facets) ? facets : 8))),
        });
        break;
      }
      default: {
        // Permite directivas simbólicas HELIX incrustadas (SET, MESH_NODE, MAT_ORM, FRAME_SEQ)
        if (!/^(SET|MESH_NODE|MAT_ORM|FRAME_SEQ|LAGRANGE_STEP|GEOM_SEAL|LEY)$/i.test(cmd)) {
          errors.push(`L${lineNum}: directiva desconocida '${cmd}'.`);
        }
      }
    }
  });

  if (cues.length === 0) {
    errors.push('El guion .qomega debe definir al menos un CUE o VINETA.');
  }

  // Verificar orden causal de cues
  const sortedCues = [...cues].sort((a, b) => a.startSec - b.startSec);

  return {
    valid: errors.length === 0,
    errors,
    title,
    author,
    fps,
    width,
    height,
    duracionSeg,
    framesTotales,
    selloResonancia,
    harmonicBaseHz,
    polarityContrast,
    cues: sortedCues,
    rawLines,
  };
}

import type { Recipe } from '../comic.schema';

function sanitizeQuotedText(input: string): string {
  return input.replace(/["\r\n]/g, "'").trim();
}

function inferSceneKeyFromRecipe(recipe: Recipe, label: string, index: number): ComicCue['sceneKey'] {
  const lower = `${recipe.id} ${label}`.toLowerCase();
  if (lower.includes('lobo') || lower.includes('ojos') || lower.includes('puerta') || lower.includes('casa')) {
    return 'caperucita_lobo';
  }
  if (lower.includes('cauchy') || lower.includes('reloj') || lower.includes('cuántico') || lower.includes('cristal') || lower.includes('ley')) {
    return 'observatorio_leyes';
  }
  if (lower.includes('teatro') || lower.includes('telón') || lower.includes('catarsis') || lower.includes('cazador') || recipe.universo === 'prime-time-teatro') {
    return 'teatro_escenario';
  }
  if (recipe.universo === 'ciencia-ficcion-futuro' || recipe.universo === 'documental-dimensional') {
    return index % 2 === 0 ? 'observatorio_leyes' : 'teatro_escenario';
  }
  return 'caperucita_bosque';
}

/**
 * Convierte cualquier Recipe (Contrato de 8 Leyes) a un guion `.qomega` determinista
 * listo para el empaquetador `.cristal` y el verificador SMT-LIBv2.
 */
export function recipeToQOmega(recipe: Recipe): string {
  const duracionSeg = Math.max(1, Math.round(recipe.vibration.durationMs / 1000));
  const fps = recipe.vibration.fps === 24 || recipe.vibration.fps === 30 || recipe.vibration.fps === 60
    ? recipe.vibration.fps
    : 60;
  const framesTotales = recipe.id === 'caperucita-cap-01'
    ? 400
    : Math.min(20000, Math.max(120, Math.round(duracionSeg * 2)));
  const sello = recipe.id === 'caperucita-cap-01'
    ? '56073372'
    : String(recipe.mentalism.seed >>> 0);

  const lines: string[] = [
    `# Guion Q-Omega determinista generado desde Recipe ${recipe.id}`,
    `TITULO "${sanitizeQuotedText(recipe.id)}"`,
    `AUTOR "Javier Alberto Abreu Molina"`,
    `LIENZO 1280 720 ${fps}`,
    `DURACION ${duracionSeg} ${framesTotales}`,
    `SELLO ${sello}`,
    `ARMONIA 432 ${(0.45 + recipe.rhythm.dissipationK * 10).toFixed(2)}`,
  ];

  const beats = recipe.vibration.beats;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const startSec = Math.max(0, Math.min(b.t, duracionSeg - 1));
    const nextT = i < beats.length - 1 ? beats[i + 1].t : duracionSeg;
    const endSec = Math.min(duracionSeg, Math.max(startSec + 1, nextT));
    const sceneKey = inferSceneKeyFromRecipe(recipe, b.label, i);
    const speaker = `ACTO_${b.act}`;
    const yawDeg = ((i % 2 === 0 ? -1 : 1) * (8 + b.act * 6)).toFixed(0);
    const polarity = (b.tension * 2 - 1).toFixed(2);
    const hz = Math.round(432 + b.tension * 192);
    const facets = 6 + (b.act * 2);

    lines.push(
      `CUE V${i + 1} ${startSec} ${endSec} ${sceneKey} "${speaker}" "${sanitizeQuotedText(b.label)}" ${yawDeg} ${polarity} ${hz} ${facets}`,
    );
  }

  return lines.join('\n') + '\n';
}

