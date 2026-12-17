// src/comic.schema.ts
// Cristal Cómics — Contrato de datos de las 8 leyes.
// Autor: Javier Alberto Abreu Molina
// Licencia: Apache-2.0

export const VERSION = 1 as const;

export interface Mentalism {
  seed: number;
  generator: 'xorshift32';
}

export interface Correspondence {
  requires: string[];
  ensures: string[];
  lerpDomain: [number, number];
}

export interface Beat {
  t: number;
  tension: number;
  act: 1 | 2 | 3;
  label: string;
}

export interface Vibration {
  durationMs: number;
  fps: number;
  beats: Beat[];
}

export interface Polarity {
  states: Record<string, boolean>;
}

export type TensionCurve = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'sine';

export interface Rhythm {
  tensionCurve: TensionCurve;
  dissipationK: number;
  decay: 'exp(-2*k*t)';
}

export type TrackType = 'camera' | 'audio' | 'light' | 'physics' | 'panel';

export interface Keyframe {
  t: number;
  v: unknown;
}

export interface Track {
  id: string;
  type: TrackType;
  keyframes: Keyframe[];
}

export type CueAction = 'play' | 'pause' | 'set' | 'emit';

export interface Cue {
  t: number;
  track: string;
  action: CueAction;
  value: unknown;
}

export interface CauseEffect {
  tracks: Track[];
  cues: Cue[];
}

export interface Gender {
  generator: 'xorshift32';
  container: {
    type: 'Float32Array';
    stride: 7;
    length: number;
  };
}

export interface Unity {
  fingerprint: string;
  ledgerEntry: string;
  snapshotAt: number[];
}

export type LayerPhysics = 'viscoelastic' | 'rigid';
export type LayerMaterial = 'cauchy-glass' | 'matte' | 'emissive';

export interface Layer {
  id: string;
  depth: number;
  physics: LayerPhysics;
  material: LayerMaterial;
  triangleBudget: number;
}

export type InputType = 'text' | 'image' | 'video' | 'audio' | 'mixed';

export interface Dimensioning {
  inputType: InputType;
  layers: Layer[];
}

export type AmbientType = 'forest' | 'moon' | 'town' | 'abstract';

export interface Ambient {
  type: AmbientType;
  seed: number;
  params: Record<string, number | string | boolean>;
}

export type AgentModel = 'gemini' | 'offline';

export interface AgentConfig {
  systemInstruction: string;
  model: AgentModel;
  fallback: boolean;
}

export interface Agents {
  omega1: AgentConfig;
  arquitecto: AgentConfig;
  protocoloL2: AgentConfig;
}

export interface Output {
  videoFile: string;
  fps: number;
  durationMs: number;
  hasDepth: boolean;
}

export type UniversoId =
  | 'buenos-dias-austro'
  | 'ciencia-para-todos'
  | 'cuentos-vivos'
  | 'noticiero-austro'
  | 'documental-dimensional'
  | 'historia-austro'
  | 'cine-clasico'
  | 'prime-time-teatro'
  | 'ciencia-ficcion-futuro'
  | 'repeticiones-fondo';

export interface Recipe {
  version: typeof VERSION;
  id: string;
  mentalism: Mentalism;
  correspondence: Correspondence;
  vibration: Vibration;
  polarity: Polarity;
  rhythm: Rhythm;
  causeEffect: CauseEffect;
  gender: Gender;
  unity: Unity;
  dimensioning: Dimensioning;
  ambient: Ambient;
  agents: Agents;
  output: Output;
  universo: UniversoId;
  adn: {
    cauchy: boolean;
    z3: boolean;
    determinismo: boolean;
    agentes: boolean;
    auditoria: boolean;
  };
}

export function validateStructure(r: unknown): r is Recipe {
  if (!r || typeof r !== 'object') return false;
  const o = r as Record<string, unknown>;

  const leyes = [
    'mentalism', 'correspondence', 'vibration', 'polarity',
    'rhythm', 'causeEffect', 'gender', 'unity',
  ];
  for (const ley of leyes) {
    if (!(ley in o)) return false;
  }

  if (o.version !== VERSION) return false;
  if (typeof o.id !== 'string' || o.id.length === 0) return false;

  const mentalism = o.mentalism as Mentalism | undefined;
  if (mentalism?.generator !== 'xorshift32') return false;
  if (typeof mentalism?.seed !== 'number') return false;

  const gender = o.gender as Gender | undefined;
  if (gender?.container?.stride !== 7) return false;
  if (gender?.container?.type !== 'Float32Array') return false;

  const vibration = o.vibration as Vibration | undefined;
  if (!vibration || vibration.fps <= 0 || vibration.durationMs <= 0) return false;
  if (!Array.isArray(vibration.beats) || vibration.beats.length === 0) return false;

  const unity = o.unity as Unity | undefined;
  if (typeof unity?.fingerprint !== 'string') return false;
  if (!Array.isArray(unity?.snapshotAt)) return false;

  const output = o.output as Output | undefined;
  if (typeof output?.videoFile !== 'string') return false;
  if (output?.fps !== vibration.fps) return false;
  if (output?.durationMs !== vibration.durationMs) return false;

  if (typeof o.universo !== 'string') return false;
  if (!o.adn || typeof o.adn !== 'object') return false;

  return true;
}

export function invariantesSemanticas(r: Recipe): string[] {
  const errores: string[] = [];
  const dur = r.vibration.durationMs / 1000;
  const beats = r.vibration.beats;

  if (!beats || beats.length === 0) {
    errores.push('beats vacío');
    return errores;
  }

  if (beats[0].t < 0) errores.push('beat inicial antes de t=0');
  if (beats[beats.length - 1].t > dur) errores.push('beat final después de duración');

  for (let i = 1; i < beats.length; i++) {
    if (beats[i].t < beats[i - 1].t) errores.push(`beats desordenados en i=${i}`);
    if (beats[i].tension < 0 || beats[i].tension > 1) {
      errores.push(`tensión fuera de [0,1] en i=${i}`);
    }
  }

  if (r.unity.snapshotAt.some((s) => s < 0 || s > dur)) {
    errores.push('snapshot fuera de duración');
  }

  if (r.dimensioning.layers.length === 0) {
    errores.push('sin capas en dimensioning');
  }

  for (const layer of r.dimensioning.layers) {
    if (layer.depth < 0 || layer.depth > 1) {
      errores.push(`depth fuera de [0,1] en capa ${layer.id}`);
    }
    if (layer.triangleBudget <= 0) {
      errores.push(`triangleBudget inválido en capa ${layer.id}`);
    }
  }

  const hasPico = beats.some((b) => b.act === 2 && b.tension >= 0.8);
  if (!hasPico) errores.push('no hay pico en el acto 2 (debe tener tensión >= 0.8)');

  return errores;
}

export const GALDR_YGGDRASIL_DEFAULT: Recipe = {
  version: VERSION,
  id: 'galdr-despertar-yggdrasil',

  mentalism: { seed: 33137, generator: 'xorshift32' },

  correspondence: {
    requires: ['beats.length > 0', 'fps > 0', 'seed > 0'],
    ensures: ['video.duration === durationMs', 'fingerprint === sha256(recipe)', 'decay === exp(-2*k*t)'],
    lerpDomain: [0, 1],
  },

  vibration: {
    durationMs: 300000,
    fps: 60,
    beats: [
      { t: 0,   tension: 0.14, act: 1, label: 'El fresno Yggdrasil despierta bajo la aurora y los 33 primos P₃₃.' },
      { t: 40,  tension: 0.28, act: 1, label: 'Bragi el Skáld inicia la transmisión bilingüe desde Midgard.' },
      { t: 90,  tension: 0.48, act: 2, label: 'Las runas talladas en el observatorio revelan la refracción de Cauchy.' },
      { t: 140, tension: 0.68, act: 2, label: 'El puente Bifröst proyecta la malla Pauli-SoA de 28 bytes por celda.' },
      { t: 180, tension: 0.94, act: 2, label: 'Clímax en la Forja de Sindri: oro fundido y resonancia a 432 Hz.' },
      { t: 220, tension: 0.84, act: 2, label: 'El ojo de Mímir sella el diálogo vivo con el espectador.' },
      { t: 260, tension: 0.62, act: 3, label: 'La Völva ordena el coro de formantes F₁, F₂ y F₃ en el gran salón.' },
      { t: 285, tension: 0.34, act: 3, label: 'Verificación SMT SAT y cierre armónico sobre la raíz Merkle.' },
      { t: 300, tension: 0.12, act: 3, label: 'Yggdrasil queda en vigilia continua sobre GALDR TV.' },
    ],
  },

  polarity: {
    states: { aurora_activa: true, forja_sindri: true, observatorio_runas: true, sombra_ragnarok: false },
  },

  rhythm: {
    tensionCurve: 'ease-in-out',
    dissipationK: 0.02,
    decay: 'exp(-2*k*t)',
  },

  causeEffect: {
    tracks: [
      {
        id: 'cam',
        type: 'camera',
        keyframes: [
          { t: 0,   v: [0, 0, 10] },
          { t: 90,  v: [0.3, 0.1, 8] },
          { t: 180, v: [0.6, -0.2, 5] },
          { t: 260, v: [0.4, 0, 4] },
          { t: 300, v: [0, 0, 6] },
        ],
      },
      {
        id: 'music',
        type: 'audio',
        keyframes: [
          { t: 0,   v: 'himno_yggdrasil' },
          { t: 90,  v: 'canto_runas_p33' },
          { t: 180, v: 'fragua_sindri' },
          { t: 260, v: 'coro_volva' },
          { t: 300, v: 'vigilia_aurora' },
        ],
      },
    ],
    cues: [
      { t: 90,  track: 'cam', action: 'set', value: [0.3, 0.1, 8] },
      { t: 140, track: 'cam', action: 'set', value: 'bifrost_pauli_soa' },
      { t: 180, track: 'cam', action: 'set', value: [1, 0, 4] },
      { t: 220, track: 'cam', action: 'emit', value: 'ojo_mimir_dialogo' },
      { t: 285, track: 'music', action: 'play', value: 'sello_smt_sat' },
    ],
  },

  gender: {
    generator: 'xorshift32',
    container: { type: 'Float32Array', stride: 7, length: 16384 },
  },

  unity: {
    fingerprint: 'sha256:33137560galdr0yggdrasil0helix0v2',
    ledgerEntry: 'ledger:galdr-yggdrasil-001',
    snapshotAt: [0, 40, 90, 140, 180, 220, 260, 285, 300],
  },

  dimensioning: {
    inputType: 'mixed',
    layers: [
      { id: 'fiordo_basalto',   depth: 0.10, physics: 'rigid',        material: 'matte',        triangleBudget: 2000 },
      { id: 'yggdrasil_cristal', depth: 0.32, physics: 'viscoelastic', material: 'cauchy-glass', triangleBudget: 4800 },
      { id: 'salon_runas',      depth: 0.52, physics: 'rigid',        material: 'matte',        triangleBudget: 2600 },
      { id: 'presentador_skald', depth: 0.78, physics: 'viscoelastic', material: 'emissive',     triangleBudget: 3800 },
      { id: 'yunque_sindri',    depth: 0.88, physics: 'viscoelastic', material: 'cauchy-glass', triangleBudget: 3000 },
      { id: 'aurora_cenital',   depth: 0.96, physics: 'rigid',        material: 'emissive',     triangleBudget: 1600 },
    ],
  },

  ambient: {
    type: 'forest',
    seed: 33137,
    params: {
      aurora_intensidad: 0.88,
      luz_rayos: true,
      runas_activas: 33,
      manto_runico: '#B91C1C',
      cuarzo_yggdrasil: '#38BDF8',
      oro_sindri: '#F59E0B',
    },
  },

  agents: {
    omega1: {
      systemInstruction: 'Eres Bragi Skáld, narrador IA bilingüe de GALDR TV en lenguaje HELIX. Articulas historia nórdica, anglosajona y ciencia de los 33 primos P₃₃ sin alucinaciones.',
      model: 'gemini',
      fallback: true,
    },
    arquitecto: {
      systemInstruction: 'Eres El Arquitecto HELIX. Construyes escenas con memoria Pauli-SoA de 28 B/celda, refracción de Cauchy, filtro Weber-Fechner (ΔI/I ≥ 0.045) y 24 huesos en 6-DoF.',
      model: 'gemini',
      fallback: true,
    },
    protocoloL2: {
      systemInstruction: 'Eres Protocolo L2 (Aduana SMT). Verificas invariantes sobre Q16.16 y P₃₃ en cada turno de emisión o videollamada antes de renderizar en pantalla.',
      model: 'gemini',
      fallback: true,
    },
  },

  output: {
    videoFile: 'galdr_yggdrasil.mp4',
    fps: 60,
    durationMs: 300000,
    hasDepth: true,
  },

  universo: 'cuentos-vivos',

  adn: {
    cauchy: true,
    z3: true,
    determinismo: true,
    agentes: true,
    auditoria: true,
  },
};

export function validarRecipeBasico(r: Recipe): string[] {
  const errores: string[] = [];
  if (!validateStructure(r)) {
    errores.push('Falla validación estructural básica del Recipe');
  }
  errores.push(...invariantesSemanticas(r));
  return errores;
}
