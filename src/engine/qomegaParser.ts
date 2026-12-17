import type { Recipe } from '../comic.schema';
import { ComicCue, GaldrSceneKey, ParsedQOmegaRecipe } from './types';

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

const VALID_SCENE_KEYS = new Set<GaldrSceneKey>([
  'yggdrasil_aurora',
  'runas_observatorio',
  'forja_sindri',
  'estudio_galdr_tv',
]);

function normalizeSceneKey(raw: string): GaldrSceneKey {
  if (VALID_SCENE_KEYS.has(raw as GaldrSceneKey)) {
    return raw as GaldrSceneKey;
  }
  if (raw === 'observatorio_leyes') return 'runas_observatorio';
  if (raw === 'teatro_escenario') return 'estudio_galdr_tv';
  if (raw.includes('forja') || raw.includes('sindri')) return 'forja_sindri';
  return 'yggdrasil_aurora';
}

/**
 * Parsea un guion declarativo HELIX / `.qomega` de forma 100% determinista.
 */
export function parseQOmegaScript(script: string): ParsedQOmegaRecipe {
  const rawLines = script.split(/\r?\n/);
  const errors: string[] = [];

  let title = 'GALDR TV — Emisión HELIX';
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
        if (args.length < 6) {
          errors.push(`L${lineNum}: CUE requiere <id> <inicio> <fin> <escena> <voz> <texto>.`);
          break;
        }
        const id = args[0];
        const startSec = Number(args[1]);
        const endSec = Number(args[2]);
        const sceneKey = normalizeSceneKey(args[3]);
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
        // Permite directivas simbólicas HELIX incrustadas
        if (!/^(SET|MESH_NODE|MAT_ORM|FRAME_SEQ|LAGRANGE_STEP|GEOM_SEAL|LEY|KERN_BOOT|AUTH_CHECK|SOA_INIT|WEBER_GUARD|CAUCHY_MAT|RIG_24|RIG_SPEAK|TORIC_CAM|OMEGA_UNIFY|MERKLE_SEAL|EXIT_OK|ᛇᚢ|ᛗᚦ|ᚠᛗ|ᚹᛋ|ᚳᛗ|ᛒᛞ|ᛒᚩ|ᚱᛉ|ᛇᛥ|ᚫᚪ|ᚳᛏ)$/i.test(cmd)) {
          errors.push(`L${lineNum}: directiva desconocida '${cmd}'.`);
        }
      }
    }
  });

  if (cues.length === 0) {
    errors.push('El guion .qomega debe definir al menos un CUE o VINETA.');
  }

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

function sanitizeQuotedText(input: string): string {
  return input.replace(/["\r\n]/g, "'").trim();
}

function inferSceneKeyFromRecipe(recipe: Recipe, label: string, index: number): GaldrSceneKey {
  const lower = `${recipe.id} ${label}`.toLowerCase();
  if (lower.includes('forja') || lower.includes('sindri') || lower.includes('yunque') || lower.includes('oro') || lower.includes('ragnar')) {
    return 'forja_sindri';
  }
  if (lower.includes('cauchy') || lower.includes('runa') || lower.includes('observatorio') || lower.includes('mímir') || lower.includes('mimir')) {
    return 'runas_observatorio';
  }
  if (
    lower.includes('noticiero') ||
    lower.includes('galdr tv') ||
    lower.includes('estudio') ||
    lower.includes('teatro') ||
    recipe.universo === 'noticiero-austro' ||
    recipe.universo === 'prime-time-teatro'
  ) {
    return 'estudio_galdr_tv';
  }
  if (recipe.universo === 'ciencia-ficcion-futuro' || recipe.universo === 'documental-dimensional') {
    return index % 2 === 0 ? 'runas_observatorio' : 'estudio_galdr_tv';
  }
  return 'yggdrasil_aurora';
}

/**
 * Convierte cualquier Recipe (Contrato de 8 Leyes) a un guion `.qomega` determinista en ecosistema HELIX.
 */
export function recipeToQOmega(recipe: Recipe): string {
  const duracionSeg = Math.max(1, Math.round(recipe.vibration.durationMs / 1000));
  const fps = recipe.vibration.fps === 24 || recipe.vibration.fps === 30 || recipe.vibration.fps === 60
    ? recipe.vibration.fps
    : 60;
  const framesTotales = recipe.id === 'galdr-despertar-yggdrasil'
    ? 400
    : Math.min(20000, Math.max(120, Math.round(duracionSeg * 2)));
  const sello = recipe.id === 'galdr-despertar-yggdrasil'
    ? '56073372'
    : String(recipe.mentalism.seed >>> 0);

  const lines: string[] = [
    `# GALDR TV / HELIX — Guion determinista generado desde Recipe ${recipe.id}`,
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
