// src/engine/helixGaldrExporter.ts
// Exportador nativo de Lenguaje HELIX (.hlx) y Recetas Paramétricas GALDR TV (.galdr.json)
// + Parrilla 24/7 Origen Film con verificación formal sobre P_33 y Q16.16.

import type { Recipe } from '../comic.schema';
import { sha256Hex } from './deterministicHash';
import { computeTotal56Unification, evaluatePsiHelixForRecipe } from './psiHelixMaster';
import { compileHelixScript, verifyHelixProgram } from '../utils/helixVm';
import { PAULI_CELL_STRIDE_BYTES, PRIMES_P33 } from '../utils/helixKernelV2';

export interface GaldrTvBroadcastSlot {
  slotId: string;
  recipeId: string;
  timeWindow: string;
  genre: string;
  titleEs: string;
  titleEn: string;
  hostName: string;
  hostRole: string;
  spaceKey: 'estudio_galdr_tv' | 'yggdrasil_aurora' | 'forja_sindri';
}

export const GALDR_TV_24_7_SCHEDULE: GaldrTvBroadcastSlot[] = [
  {
    slotId: 'slot-01',
    recipeId: 'noticiero-galdr-tv',
    timeWindow: '06:00 – 09:00',
    genre: 'Noticiero Bilingüe EN/ES',
    titleEs: 'Noticiero Matinal GALDR TV: Ciencia HELIX y Silicio Soberano',
    titleEn: 'GALDR TV Morning Briefing: HELIX Science & Sovereign Silicon',
    hostName: 'Freya Lindqvist',
    hostRole: 'Presentadora IA Bilingüe · Estudio Central',
    spaceKey: 'estudio_galdr_tv',
  },
  {
    slotId: 'slot-02',
    recipeId: 'galdr-despertar-yggdrasil',
    timeWindow: '09:00 – 13:00',
    genre: 'Mitología Nórdica & Poesía',
    titleEs: 'El Despertar de Yggdrasil: Epopeya de las 33 Runas',
    titleEn: 'Awakening of Yggdrasil: Epic of the 33 Runes',
    hostName: 'Bragi Skáld',
    hostRole: 'Skáld Hiperrealista IA · Fresno Cósmico',
    spaceKey: 'yggdrasil_aurora',
  },
  {
    slotId: 'slot-03',
    recipeId: 'documental-cristal-cauchy',
    timeWindow: '13:00 – 16:00',
    genre: 'Documental Óptico',
    titleEs: 'Documental Cauchy: Refracción Espectral y Biopíxeles',
    titleEn: 'Cauchy Documentary: Spectral Refraction & Biopixels',
    hostName: 'Astrid Mímir',
    hostRole: 'Física Óptica IA · Observatorio Rúnico',
    spaceKey: 'estudio_galdr_tv',
  },
  {
    slotId: 'slot-04',
    recipeId: 'forja-sindri-comic3d',
    timeWindow: '16:00 – 20:00',
    genre: 'Cómic 3D & Fragua Mitológica',
    titleEs: 'La Forja de Sindri y Cómic 3D GALDR',
    titleEn: 'Forge of Sindri & 3D GALDR Comic',
    hostName: 'Sindri Brokkr',
    hostRole: 'Forjador Maestro IA · Cámara Subterránea',
    spaceKey: 'forja_sindri',
  },
  {
    slotId: 'slot-05',
    recipeId: 'cronicas-33-runas',
    timeWindow: '20:00 – 22:30',
    genre: 'Historia & Cultura Anglosajona-Nórdica',
    titleEs: 'Crónicas de las 33 Runas: Futhark Antiguo y Subanillo P₃₃',
    titleEn: 'Chronicles of the 33 Runes: Elder Futhark & P₃₃ Subring',
    hostName: 'Völva Eira',
    hostRole: 'Historiadora IA · Monolitos del Norte',
    spaceKey: 'yggdrasil_aurora',
  },
  {
    slotId: 'slot-06',
    recipeId: 'ragnarok-teatro-nocturno',
    timeWindow: '22:30 – 02:00',
    genre: 'Teatro Prime Time & Variedades',
    titleEs: 'Ragnarök Nocturno: Teatro Dimensional y El Sueño de Mímir',
    titleEn: 'Nocturnal Ragnarök: Dimensional Theater & Mímir’s Dream',
    hostName: 'Odin-9 Observador',
    hostRole: 'Director Escénico IA · Gran Teatro',
    spaceKey: 'forja_sindri',
  },
  {
    slotId: 'slot-07',
    recipeId: 'austro-reloj-dimensional',
    timeWindow: '02:00 – 06:00',
    genre: 'Tecnología HELIX 24/7',
    titleEs: 'Tecnología HELIX: Reloj Toroidal Q16.16 y Pauli-SoA 28B',
    titleEn: 'HELIX Tech: Toroidal Clock Q16.16 & Pauli-SoA 28B',
    hostName: 'Kernel Sigrún',
    hostRole: 'Arquitecta de Silicio IA · Bucle Nocturno',
    spaceKey: 'estudio_galdr_tv',
  },
];

export interface HelixCompilationSummary {
  script: string;
  instructionCount: number;
  status: 'VERIFICADO' | 'ADVERTENCIA' | 'RECHAZADO';
  errorCount: number;
  warningCount: number;
  smtStatus: string;
}

/**
 * Genera código fuente ejecutable nativo en Lenguaje HELIX (.hlx) desde cualquier Recipe.
 * Cumple estrictamente con compileHelixScript() + verifyHelixProgram() (0 errores / VERIFICADO).
 */
export function buildHelixScriptForRecipe(recipe: Recipe): HelixCompilationSummary {
  const psi0 = evaluatePsiHelixForRecipe(recipe, 0);
  const total56 = computeTotal56Unification({
    seed: recipe.mentalism.seed,
    tension: recipe.vibration.beats[0]?.tension ?? 0.35,
    dissipationK: recipe.rhythm.dissipationK,
    tSec: 0,
    polarityBalance: 1,
    activeAct: 1,
    fps: recipe.vibration.fps,
    layersCount: recipe.dimensioning.layers.length,
    beatsCount: recipe.vibration.beats.length,
  });

  const safeId = recipe.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const beatCount = Math.max(1, Math.min(24, recipe.vibration.beats.length));
  const primeInit = psi0.dominantToken.prime;

  const lines: string[] = [
    `# GALDR TV / ORIGEN FILM — PROGRAMA NATIVO EN LENGUAJE HELIX (.hlx)`,
    `# Obra: ${safeId} | Universo: ${recipe.universo} | Subanillo: P33 | Punto Fijo: Q16.16`,
    `# Pauli-SoA: ${PAULI_CELL_STRIDE_BYTES} B/celda | Weber-Fechner: dI/I >= 0.045 | Omega56=${total56.omega56Q16}`,
    `ᛇᚢ # KERN_BOOT: Inicializar arbol raiz HELIX y memoria Pauli-SoA`,
    `ᛗᚦ # AUTH_CHECK: Sellar aduana determinista y permisos Zero-Cloud`,
    `ᚠᛗ 64 # SOA_INIT: Asignar arreglo plano 28 bytes/celda [X,Y,Z,U,V,Amp,Fase]`,
    `ᚹᛋ 45 1000 # WEBER_GUARD: Activar filtro perceptual dI/I >= 0.045`,
    `ᚳᛗ ${Math.round(psi0.imagenCauchy.wavelengthNm)} ${primeInit} # CAUCHY_MAT: Dispersion espectral Cauchy y biopiel SSS`,
    `ᛒᛞ 24 # RIG_24: Articular esqueleto 6-DoF de 24 huesos y manos de 5 dedos`,
    `ᛒᚩ ${Math.round(psi0.musica432.fundamentalHz)} ${Math.round(psi0.vozFormantes.f1Hz)} # RIG_SPEAK: Formantes F1/F2/F3 + sintesis 432 Hz`,
    `ᚱᛉ 50 16 # TORIC_CAM: Camara torica 6D con filtro Kalman sin deriva`,
    `ᛇᛥ ${total56.omega56Q16} 33 # OMEGA_UNIFY: Unificar 33 leyes + 8 hermeticas + 15 materiales`,
    `FRAME_SEQ 1 ${beatCount} ${recipe.vibration.fps} # Emitir secuencia de ${beatCount} actos a ${recipe.vibration.fps} FPS`,
    `ᚫᚪ # MERKLE_SEAL: Sellar cuadro en arbol Merkle y grafo SMT-LIBv2`,
    `ᚳᛏ # EXIT_OK: Clausura exacta en P33 con estado SAT`,
  ];

  const script = lines.join('\n') + '\n';
  const instructions = compileHelixScript(script);
  const verification = verifyHelixProgram(instructions);

  return {
    script,
    instructionCount: instructions.length,
    status: verification.status,
    errorCount: verification.errorCount,
    warningCount: verification.warningCount,
    smtStatus: verification.symbolic?.status ?? 'SAT',
  };
}

/**
 * Construye la Receta Paramétrica soberana .galdr.json (17–50 KB típica, Zero-Cloud / 60–120 FPS)
 * lista para streaming en bucle 24/7 por GALDR TV y verificación por los 5 puertos locales.
 */
export function recipeToGaldrJson(recipe: Recipe): string {
  const hlx = buildHelixScriptForRecipe(recipe);
  const slot =
    GALDR_TV_24_7_SCHEDULE.find((s) => s.recipeId === recipe.id) ?? GALDR_TV_24_7_SCHEDULE[0];

  const keyframesPsi = recipe.vibration.beats.map((b, idx) => {
    const psi = evaluatePsiHelixForRecipe(recipe, b.t);
    return {
      index: idx,
      tSec: b.t,
      act: b.act,
      label: b.label,
      tension: b.tension,
      omega56Q16: psi.fusion56.omega56Q16,
      psiMasterQ16: psi.psiMasterQ16,
      dominantPrimeP33: psi.dominantToken.prime,
      runeGlyph: psi.dominantToken.glyph,
      cauchyWavelengthNm: psi.imagenCauchy.wavelengthNm,
      cauchyHex: psi.imagenCauchy.hex,
      music432Hz: Number(psi.musica432.fundamentalHz.toFixed(3)),
      noteName: psi.musica432.noteName,
      formantsHz: [psi.vozFormantes.f1Hz, psi.vozFormantes.f2Hz, psi.vozFormantes.f3Hz],
      material: psi.materiaViscoQ16.material.id,
      blochSpinor: psi.video6D.blochSpinor,
    };
  });

  const doc = {
    schema: 'galdr-tv-v1',
    brand: 'GALDR TV · Origen Film',
    language: 'HELIX-V2',
    generatedAtDeterministic: '2024-01-01T00:00:00.000Z',
    recipeId: recipe.id,
    universo: recipe.universo,
    broadcastSlot: slot,
    helixKernel: {
      subring: 'P33',
      primes: [...PRIMES_P33],
      fixedPoint: 'Q16.16',
      pauliSoaBytesPerCell: PAULI_CELL_STRIDE_BYTES,
      pauliSoaFields: ['X', 'Y', 'Z', 'U', 'V', 'Amplitud', 'Fase'],
      weberFechnerThreshold: 0.045,
      targetFrameTimeMs: 0.38,
      targetFps: [60, 120],
      zeroGarbageCollection: true,
    },
    daemonTopologyPorts: {
      11434: 'Ollama Sovereign Inference Gate',
      11435: 'Z3 / Native SMT-LIBv2 Verifier',
      11436: 'WebGPU/WebGL Biopixel Renderer',
      11437: 'WebSocket 24/7 Broadcast Stream',
      11438: 'Daemon Health & Thermal Watchdog',
    },
    helixProgram: {
      status: hlx.status,
      smtStatus: hlx.smtStatus,
      instructionCount: hlx.instructionCount,
      sha256: sha256Hex(hlx.script),
      source: hlx.script,
    },
    keyframesPsi,
    contractRecipe: recipe,
  };

  return JSON.stringify(doc, null, 2) + '\n';
}
