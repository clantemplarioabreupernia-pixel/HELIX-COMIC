// src/engine/deterministic.ts
// Motor determinista xorshift32, buffer Stride-7, evaluador de tensión y verificador Z3/SMT-LIBv2.

import { sha256Hex } from './deterministicHash';
import { solveSmtLib2Native, NativeSmtResult } from '../utils/helixNativeSmt';
import {
  Beat,
  Recipe,
  TensionCurve,
  invariantesSemanticas,
  validateStructure,
} from '../comic.schema';

export class XorShift32 {
  private state: number;

  constructor(seed: number) {
    const s = Math.trunc(seed) >>> 0;
    this.state = s === 0 ? 0x6d2b79f5 : s;
  }

  nextU32(): number {
    let x = this.state;
    x ^= (x << 13) >>> 0;
    x ^= x >>> 17;
    x ^= (x << 5) >>> 0;
    this.state = x >>> 0;
    return this.state;
  }

  nextFloat01(): number {
    return this.nextU32() / 4294967296;
  }
}

export function generateGenderBuffer(seed: number, length: number): Float32Array {
  const safeLen = Math.max(64, Math.min(32768, Math.floor(length)));
  const stride = 7;
  const buf = new Float32Array(safeLen * stride);
  const rng = new XorShift32(seed);

  for (let i = 0; i < safeLen; i++) {
    const base = i * stride;
    buf[base + 0] = rng.nextFloat01() * 2 - 1; // PosX [-1..1]
    buf[base + 1] = rng.nextFloat01() * 2 - 1; // PosY [-1..1]
    buf[base + 2] = rng.nextFloat01();         // PosZ [0..1]
    buf[base + 3] = (rng.nextFloat01() - 0.5) * 0.08; // VelX
    buf[base + 4] = (rng.nextFloat01() - 0.5) * 0.08; // VelY
    buf[base + 5] = (rng.nextFloat01() - 0.5) * 0.04; // VelZ
    buf[base + 6] = rng.nextFloat01() * 0.35;         // StressMag
  }
  return buf;
}

function applyCurve(u: number, curve: TensionCurve): number {
  const t = Math.max(0, Math.min(1, u));
  switch (curve) {
    case 'linear':
      return t;
    case 'ease-in':
      return t * t;
    case 'ease-out':
      return 1 - (1 - t) * (1 - t);
    case 'ease-in-out':
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    case 'sine':
      return 0.5 - 0.5 * Math.cos(Math.PI * t);
    default:
      return t;
  }
}

export function evaluateTensionAt(
  t: number,
  beats: Beat[],
  curve: TensionCurve,
  dissipationK: number,
): number {
  if (beats.length === 0) return 0;
  if (t <= beats[0].t) return beats[0].tension;
  if (t >= beats[beats.length - 1].t) return beats[beats.length - 1].tension;

  for (let i = 0; i < beats.length - 1; i++) {
    const a = beats[i];
    const b = beats[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = Math.max(1e-6, b.t - a.t);
      const localU = (t - a.t) / span;
      const eased = applyCurve(localU, curve);
      const raw = a.tension + (b.tension - a.tension) * eased;
      // Modulación armónica amortiguada exp(-2*k*localU)
      const ripple = Math.sin(localU * Math.PI * 2) * 0.03 * Math.exp(-2 * dissipationK * localU);
      return Math.max(0, Math.min(1, raw + ripple));
    }
  }
  return beats[beats.length - 1].tension;
}

export function computeRecipeFingerprint(recipe: Recipe): string {
  return `sha256:${sha256Hex(JSON.stringify(recipe))}`;
}

export interface Z3VerificationReport {
  valid: boolean;
  status: 'SAT' | 'UNSAT';
  errors: string[];
  smt2: string;
  nativeResult: NativeSmtResult;
}

export function buildRecipeSmt2(recipe: Recipe): string {
  const durSec = Math.round(recipe.vibration.durationMs / 1000);
  const fps = Math.round(recipe.vibration.fps);
  const seed = Math.abs(Math.round(recipe.mentalism.seed)) + 1;
  const beatsCount = recipe.vibration.beats.length;
  const maxAct2TensionMilli = Math.round(
    recipe.vibration.beats
      .filter((b) => b.act === 2)
      .reduce((m, b) => Math.max(m, b.tension), 0) * 1000,
  );
  const layerCount = recipe.dimensioning.layers.length;
  const totalTriBudget = recipe.dimensioning.layers.reduce((acc, l) => acc + l.triangleBudget, 0);
  const maxSnap = recipe.unity.snapshotAt.reduce((m, s) => Math.max(m, Math.round(s)), 0);

  return [
    `; Verificacion Formal 8 Leyes Hermeticas — ${recipe.id}`,
    '(set-logic QF_LIA)',
    '(declare-const seed Int)',
    '(declare-const fps Int)',
    '(declare-const dur_sec Int)',
    '(declare-const beats_count Int)',
    '(declare-const act2_peak_milli Int)',
    '(declare-const layer_count Int)',
    '(declare-const total_tris Int)',
    '(declare-const max_snapshot Int)',
    `(assert (= seed ${seed}))`,
    '(assert (> seed 0))',
    `(assert (= fps ${fps}))`,
    '(assert (or (= fps 24) (= fps 30) (= fps 60)))',
    `(assert (= dur_sec ${durSec}))`,
    '(assert (> dur_sec 0))',
    `(assert (= beats_count ${beatsCount}))`,
    '(assert (>= beats_count 1))',
    `(assert (= act2_peak_milli ${maxAct2TensionMilli}))`,
    '(assert (>= act2_peak_milli 800))',
    `(assert (= layer_count ${layerCount}))`,
    '(assert (>= layer_count 1))',
    `(assert (= total_tris ${totalTriBudget}))`,
    '(assert (<= total_tris 40000))',
    `(assert (= max_snapshot ${maxSnap}))`,
    '(assert (<= max_snapshot dur_sec))',
    '(check-sat)',
    '(get-model)',
  ].join('\n');
}

export function runZ3SemanticVerification(recipe: Recipe): Z3VerificationReport {
  const errors: string[] = [];
  if (!validateStructure(recipe)) {
    errors.push('Falla validación estructural del contrato Recipe (8 Leyes).');
  }
  errors.push(...invariantesSemanticas(recipe));

  const smt2 = buildRecipeSmt2(recipe);
  const nativeResult = solveSmtLib2Native(smt2);
  const valid = errors.length === 0 && nativeResult.status === 'SAT';

  return {
    valid,
    status: valid ? 'SAT' : 'UNSAT',
    errors,
    smt2,
    nativeResult,
  };
}
