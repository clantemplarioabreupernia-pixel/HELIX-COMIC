/**
 * Tipos compartidos para Cristal Cómics — Teatro Dimensional & 8 Leyes Studio.
 */

export type HermeticLawId =
  | 'mentalismo'
  | 'correspondencia'
  | 'vibracion'
  | 'polaridad'
  | 'ritmo'
  | 'causa_efecto'
  | 'genero'
  | 'sintesis';

export interface HermeticLawEvaluation {
  id: HermeticLawId;
  index: number;
  name: string;
  principle: string;
  passed: boolean;
  metricLabel: string;
  metricValue: string;
  smtConstraint: string;
}

export interface ComicCue {
  id: string;
  title: string;
  speaker: string;
  text: string;
  startSec: number;
  endSec: number;
  sceneKey: 'caperucita_bosque' | 'caperucita_lobo' | 'observatorio_leyes' | 'teatro_escenario';
  cameraZ: number;
  cameraYawDeg: number;
  polarityBalance: number; // -1 (sombra nocturna) a +1 (luz áurea)
  harmonicHz: number;
  crystalFacetCount: number;
}

export interface ComicRecipeConfig {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  fps: 24 | 30 | 60;
  width: number;
  height: number;
  duracionSeg: number;
  framesTotales: number;
  selloResonancia: string;
  qomegaScript: string;
}

export interface ParsedQOmegaRecipe {
  valid: boolean;
  errors: string[];
  title: string;
  author: string;
  fps: number;
  width: number;
  height: number;
  duracionSeg: number;
  framesTotales: number;
  selloResonancia: string;
  harmonicBaseHz: number;
  polarityContrast: number;
  cues: ComicCue[];
  rawLines: string[];
}

export interface CristalManifest {
  version: 'cristal-v1';
  generador: 'Sintergia';
  timestamp: string;
  fps: number;
  width: number;
  height: number;
  duracionSeg: number;
  framesTotales: number;
  selloResonancia: string;
  verificacion: {
    smt2: string;
    salida: 'sat' | 'unsat' | 'unknown';
  };
  guion: {
    archivo: string;
    fingerprint: string;
  };
  video: {
    archivo: string;
    mime: string;
  };
  audio: null | {
    archivo: string;
    mime: string;
  };
  ledger: string;
  merkleRoot: string;
  psiUnified?: {
    equation: string;
    sequentialR33Q16: number;
    sequentialR33Decimal: string;
    dominantPrimeStart: number;
    wavelengthNmStart: number;
    freq432HzStart: number;
    sampleRateHz: number;
    channels: number;
  };
  fichas: Array<{ id: string; title: string; sha256: string }>;
}

export interface CristalLedgerFrame {
  index: number;
  timestampMs: number;
  cueId: string;
  sha256: string;
  psiMasterQ16?: number;
  primeP33?: number;
  mirrorParity?: 33 | -33;
}

export interface CristalLedger {
  totalFrames: number;
  merkleRoot: string;
  selloResonancia: string;
  sequentialR33Q16?: number;
  frames: CristalLedgerFrame[];
}

export interface CristalArchiveEntryInfo {
  name: string;
  size: number;
  date: string;
}

export interface CristalPackResult {
  filename: string;
  bytes: Uint8Array;
  sha256: string;
  merkleRoot: string;
  manifest: CristalManifest;
  ledger: CristalLedger;
  smt2: string;
  smtSalida: 'sat' | 'unsat' | 'unknown';
  entries: CristalArchiveEntryInfo[];
}

export interface StorybookAssetEntry {
  key: ComicCue['sceneKey'];
  title: string;
  imageUrl: string;
  palettePrimary: string;
  paletteAccent: string;
}
