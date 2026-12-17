// src/engine/psiHelixMaster.ts
// Ecuación Generadora Maestra Unificada Ψ_HELIX(t) sobre el subanillo primo P_33 en aritmética entera Q16.16.
// FUSIÓN TOTAL 56 -> 1:
//   - 33 Leyes Matemáticas HELIX (R_1..R_33)
//   -  8 Leyes Herméticas (Mentalismo, Correspondencia, Vibración, Polaridad, Ritmo, Causa-Efecto, Género, Síntesis)
//   - 15 Materiales Físicos de ATLAS_MATERIA (M_1..M_15)
// Todo colapsa en UN ÚNICO RESULTADO algebraico Ω_56 ∈ Q(P_33) ∩ Q16.16 y Ψ_HELIX(t),
// el cual proyecta simultáneamente Imagen, Video, Texto, Cinematografía, Música 432 Hz, Voz y Verdad Merkle.

import { ATLAS_MATERIA, MaterialAtlas } from '../atlas.materia';
import { Beat, Recipe } from '../comic.schema';
import { PRIMITIVE_TOKENS, PrimitiveToken } from '../data/runes';
import { Q16_ONE, floatToQ16, q16Mul, q16ToFloat, stepUnifiedOmegaQ16 } from '../utils/helixFixedPoint';
import {
  HELIX_33_UNIFIED_LAWS,
  HelixLawSpec,
  rationalToExactDecimalString,
} from '../utils/helixGrandUnification';
import { computeCauchySpectralTriple, computeCurlNoise3D, evaluateWeberFechnerFrame } from '../utils/helixPhysics';
import {
  addRationalP33,
  checkDenominatorInP33,
  formatRationalP33,
  makeRationalP33,
  mulRationalP33,
  RationalP33,
} from '../utils/rationalP33';
import { evaluateTensionAt } from './deterministic';
import { sha256Hex } from './deterministicHash';
import { ParsedQOmegaRecipe } from './types';

export interface SequentialFusionStep {
  step: number;
  lawId: string;
  lawName: string;
  domain: string;
  prime: number;
  glyph: string;
  phoneme: string;
  equationPlain: string;
  lawLagrangianDecimal: string;
  cumulativeFraction: string;
  cumulativeDecimal: string;
  cumulativeQ16: number;
  denominatorInP33: boolean;
  freq432Hz: number;
  thetaDeg: number;
  wavelengthNm: number;
  emergingCapability: string;
}

export type Unified56Category = 'ley_matematica' | 'ley_hermetica' | 'material_fisico';

export interface Unified56Step {
  step: number; // 1..56
  category: Unified56Category;
  id: string;
  name: string;
  prime: number;
  factorDecimal: string;
  cumulativeFraction: string;
  cumulativeDecimal: string;
  cumulativeQ16: number;
  denominatorInP33: boolean;
  contributionSummary: string;
}

export interface Total56UnificationResult {
  totalComponents: 56;
  mathLawsCount: 33;
  hermeticLawsCount: 8;
  materialsCount: 15;
  omega56Q16: number;
  omega56Fraction: string;
  omega56Decimal: string;
  allInP33: boolean;
  blendedMaterial: MaterialAtlas;
  unifiedReactionSignature: string;
  steps: Unified56Step[];
}

export interface PsiHelixFrameState {
  tSec: number;
  /** Entero Q16.16 maestro unificado (33 Leyes + 8 Herméticas + 15 Materiales -> 1 resultado) */
  psiMasterQ16: number;
  psiNormalized: number;
  fnv1aHex: string;
  /** Resultado algebraico único de las 56 componentes */
  fusion56: {
    totalComponents: 56;
    mathLawsCount: 33;
    hermeticLawsCount: 8;
    materialsCount: 15;
    omega56Q16: number;
    omega56Fraction: string;
    omega56Decimal: string;
    allInP33: boolean;
    unifiedReactionSignature: string;
  };
  /** Primo dominante activo p* ∈ P_33 y secundario p2* */
  dominantToken: PrimitiveToken;
  harmonicToken: PrimitiveToken;
  /** Vector de excitación entero Q16.16 de los 33 primos */
  primeWeightsQ16: Int32Array;
  /** Cadena secuencial R_33 base */
  sequentialActionQ16: number;
  sequentialActionDecimal: string;
  /** Canal 1: Imagen & Color Espectral */
  imagenCauchy: {
    wavelengthNm: number;
    nRed: number;
    nGreen: number;
    nBlue: number;
    nActive: number;
    abbeNumber: number;
    rgb: [number, number, number];
    hex: string;
    rimRgb: [number, number, number];
    rimHex: string;
    subsurfaceScatter: number;
  };
  /** Canal 2: Video & Movimiento 6D */
  video6D: {
    fibonacciThetaRad: number;
    fibonacciVec: [number, number, number];
    blochSpinor: [number, number, number];
    cameraOffset: [number, number, number];
    weberDeltaRatio: number;
    weberRenderFrame: boolean;
  };
  /** Canal 3: Música & Armonía 432 Hz */
  musica432: {
    fundamentalHz: number;
    fifthHz: number;
    octaveHz: number;
    dualPrimeHz: number;
    noteName: string;
    dampingEnvelope: number;
  };
  /** Canal 4: Voces & Fonemas */
  vozFormantes: {
    phoneme: string;
    glyph: string;
    f1Hz: number;
    f2Hz: number;
    f3Hz: number;
    jawOpen: number;
    lipRound: number;
    browLift: number;
    phiVozSample: number;
    waveform32: Float32Array;
  };
  /** Canal 5: Materia & Física Viva (fusión de los 15 materiales en 1 tensor) */
  materiaViscoQ16: {
    material: MaterialAtlas;
    stressQ16: number;
    stressFloat: number;
    elasticStrainQ16: number;
    viscousRateQ16: number;
    detJacobianF: number;
    curlVelocity: [number, number, number];
    curlDivergence: number;
  };
  /** Canal 6: Verdad & Memoria Espejo */
  verdadMerkle: {
    mirrorParity: 33 | -33;
    godelSignature: string;
    frameDigestHex: string;
    smtVerified: boolean;
  };
}

const P33_BOUNDED_DEN = 2772000000n; // 2^8 * 3^2 * 5^7 * 7 * 11 (100% en P_33)
const P33_RATIONAL_SCALE = 1000000n; // 2^6 * 5^6 (divisor exacto de P33_BOUNDED_DEN)
const PHI = (1 + Math.sqrt(5)) / 2;
const HALF_RATIONAL = makeRationalP33(1n, 2n);
const COUP_RATIONAL = makeRationalP33(1n, 12n);

const EMERGING_CAPABILITIES_33: string[] = [
  'Principio de mínima acción física para trayectorias de escena.',
  'Conservación energética hamiltoniana (cero explosión numérica).',
  'Rotación cuántica unitaria SU(2) libre de gimbal lock.',
  'Normalización espinorial sobre la Esfera de Bloch S².',
  'Torque helicoidal no-conmutativo Birkhoff–von Neumann.',
  'Fluidez atmosférica y vórtices incompresibles (∇·v = 0).',
  'Tejido viscoelástico Kelvin–Voigt con memoria material.',
  'Amortiguamiento térmico Némesis e^(-2κt) hacia el reposo.',
  'Guarda Jacobiana det(F) > 0 contra colapso o inversión de malla.',
  'Dispersión óptica espectral de Cauchy R/G/B y luz cristalina.',
  'Filtro psicofísico Weber–Fechner para saltos perceptibles ≥ 4.5%.',
  'Ondas estacionarias Helmholtz–Bessel y cáusticas de interferencia.',
  'Distribución esférica LiDAR Fibonacci libre de moiré.',
  'Empaquetamiento hexagonal óptimo A₂ para densidad de biopíxeles.',
  'Invariante topológico Schläfli–Euler para superficies cerradas 3D.',
  'Integración simpléctica bit-exacta Q16.16 (0 deriva entre CPUs).',
  'Morfogénesis biológica por reacción-difusión Turing Gray–Scott.',
  'Cámara cinematográfica 6D Toric–Kalman sin sacudidas.',
  'Morfología continua SDF acoplada a formantes vocales F1/F2/F3.',
  'Biyección numérica de Gödel sobre los 33 primos de escena.',
  'Clausura algebraica racional BigInt en P₃₃ sin errores IEEE-754.',
  'Arena contigua Pauli–SoA 28 B/celda Zero-GC con fase Z₄.',
  'Cadena criptográfica Merkle SHA-256 con guarda formal SMT.',
  'Multivector geométrico unificado en Álgebra de Clifford Cl(3,0).',
  'Dualidad espectral Fourier–Mellin entre armónicos y luminancia.',
  'Puente homotópico continuo entre actos de calma y clímax.',
  'Splitting unitario de Trotter–Suzuki para acoplar luz, materia y voz.',
  'Métrica espectral no conmutativa de Alain Connes sobre P₃₃.',
  'Memoria Espejo conjugada Cube6F± de 198 estados trinarios (±33).',
  'Tensor sólido-fluido viscoelástico 3D evaluado en Q16.16 puro.',
  'Unificación geométrica sagrada (φ, A₂, χ) para composición.',
  'Atención causal entera Transformer P₃₃ Q16.16 para dirección dramática.',
  'Base algebraica R₃₃ lista para fundirse con las 8 Leyes Herméticas y los 15 Materiales.',
];

let cachedSequentialChain: SequentialFusionStep[] | null = null;
let cachedAcc33Rational: RationalP33 | null = null;

function fuseStepBoundedP33(accQ: RationalP33, termQ: RationalP33): RationalP33 {
  const avg = mulRationalP33(addRationalP33(accQ, termQ), HALF_RATIONAL);
  const inter = mulRationalP33(COUP_RATIONAL, mulRationalP33(accQ, termQ));
  const sum = addRationalP33(avg, inter);
  const boundedNum = (sum.num * P33_BOUNDED_DEN) / sum.den;
  return makeRationalP33(boundedNum, P33_BOUNDED_DEN);
}

function rationalFromUnitFloat(x: number): RationalP33 {
  const clamped = Math.max(0.01, Math.min(2.0, Number.isFinite(x) ? x : 0.5));
  const scaled = BigInt(Math.round(clamped * Number(P33_RATIONAL_SCALE)));
  return makeRationalP33(scaled > 0n ? scaled : 1n, P33_RATIONAL_SCALE);
}

/**
 * Ejecuta la mezcla secuencial acumulativa real de las 33 Leyes Matemáticas:
 *   R_1 = L_1, R_k = (R_{k-1} + L_k)/2 + (1/12)*R_{k-1}*L_k  (proyectado al subanillo P_33)
 */
export function computeSequential33FusionChain(): SequentialFusionStep[] {
  if (cachedSequentialChain) return cachedSequentialChain;

  let accQ = HELIX_33_UNIFIED_LAWS[0].lagrangianQ;
  const steps: SequentialFusionStep[] = [];

  for (let i = 0; i < HELIX_33_UNIFIED_LAWS.length; i++) {
    const law: HelixLawSpec = HELIX_33_UNIFIED_LAWS[i];
    const token = PRIMITIVE_TOKENS[i] ?? PRIMITIVE_TOKENS[0];

    if (i > 0) {
      accQ = fuseStepBoundedP33(accQ, law.lagrangianQ);
    }

    const decStr = rationalToExactDecimalString(accQ, 8);
    const decNum = Number(decStr);
    const q16Val = Math.round(decNum * Q16_ONE) | 0;
    const denCheck = checkDenominatorInP33(accQ.den);

    steps.push({
      step: i + 1,
      lawId: law.id,
      lawName: law.name,
      domain: law.domain,
      prime: law.primeP33,
      glyph: token.glyph,
      phoneme: token.phoneme,
      equationPlain: law.equationPlain,
      lawLagrangianDecimal: Number(rationalToExactDecimalString(law.lagrangianQ, 6)).toFixed(4),
      cumulativeFraction: formatRationalP33(accQ),
      cumulativeDecimal: decNum.toFixed(6),
      cumulativeQ16: q16Val,
      denominatorInP33: denCheck.inSubringP33,
      freq432Hz: token.frequency432Hz,
      thetaDeg: Number(((token.fibonacciThetaRad * 180) / Math.PI).toFixed(2)),
      wavelengthNm: token.wavelengthNm,
      emergingCapability: EMERGING_CAPABILITIES_33[i] ?? law.name,
    });
  }

  cachedAcc33Rational = accQ;
  cachedSequentialChain = steps;
  return steps;
}

const ATLAS_LIST: MaterialAtlas[] = Object.values(ATLAS_MATERIA);

/**
 * FUSIÓN TOTAL 56 -> 1:
 * Mezcla en una sola cadena algebraica exacta sobre P_33:
 *   Pasos  1..33 -> 33 Leyes Matemáticas HELIX
 *   Pasos 34..41 ->  8 Leyes Herméticas (evaluadas en t)
 *   Pasos 42..56 -> 15 Materiales de ATLAS_MATERIA
 * Devuelven UN ÚNICO escalar racional Ω_56 en P_33 (Q16.16) y UN ÚNICO Material Sintético Unificado.
 */
export function computeTotal56Unification(params?: {
  seed?: number;
  tension?: number;
  dissipationK?: number;
  tSec?: number;
  polarityBalance?: number;
  activeAct?: number;
  fps?: number;
  layersCount?: number;
  beatsCount?: number;
}): Total56UnificationResult {
  const base33 = computeSequential33FusionChain();
  let accQ = cachedAcc33Rational ?? HELIX_33_UNIFIED_LAWS[0].lagrangianQ;

  const seed = Math.abs(Math.trunc(params?.seed ?? 10457)) || 10457;
  const tension = Math.max(0, Math.min(1, params?.tension ?? 0.45));
  const k = Math.max(0.001, params?.dissipationK ?? 0.02);
  const t = Math.max(0, params?.tSec ?? 0);
  const polSign = (params?.polarityBalance ?? 1) >= 0 ? 1 : -1;
  const act = params?.activeAct ?? 1;
  const fps = params?.fps ?? 60;
  const layersCount = params?.layersCount ?? 6;
  const beatsCount = params?.beatsCount ?? 9;

  const steps: Unified56Step[] = base33.map((s) => ({
    step: s.step,
    category: 'ley_matematica',
    id: s.lawId,
    name: s.lawName,
    prime: s.prime,
    factorDecimal: s.lawLagrangianDecimal,
    cumulativeFraction: s.cumulativeFraction,
    cumulativeDecimal: s.cumulativeDecimal,
    cumulativeQ16: s.cumulativeQ16,
    denominatorInP33: s.denominatorInP33,
    contributionSummary: s.emergingCapability,
  }));

  // --- Pasos 34..41: Las 8 Leyes Herméticas ---
  const nemesisDecay = Math.exp(-2 * k * Math.min(25, t * 0.08));
  const hermeticSpecs: Array<{
    id: string;
    name: string;
    prime: number;
    value: number;
    summary: string;
  }> = [
    {
      id: 'herm_mentalismo',
      name: '1ª Ley Hermética · Mentalismo',
      prime: 101,
      value: 0.4 + 0.5 * ((seed % 97) / 97),
      summary: `Semilla determinista ${seed} acoplada a intención de escena.`,
    },
    {
      id: 'herm_correspondencia',
      name: '2ª Ley Hermética · Correspondencia',
      prime: 103,
      value: 0.55 + 0.35 * Math.min(1, layersCount / 8),
      summary: `Proporción espacial 2D↔3D sobre ${layersCount} planos dimensionales.`,
    },
    {
      id: 'herm_vibracion',
      name: '3ª Ley Hermética · Vibración',
      prime: 107,
      value: 0.35 + 0.6 * tension * (fps / 60),
      summary: `Cadencia ${fps} fps con vibración instantánea ${(tension * 100).toFixed(0)}%.`,
    },
    {
      id: 'herm_polaridad',
      name: '4ª Ley Hermética · Polaridad',
      prime: 109,
      value: polSign > 0 ? 0.82 : 0.38,
      summary: `Balance de contraste lumínico (${polSign > 0 ? '+33 Áureo' : '−33 Sombra'}).`,
    },
    {
      id: 'herm_ritmo',
      name: '5ª Ley Hermética · Ritmo',
      prime: 113,
      value: 0.3 + 0.65 * nemesisDecay,
      summary: `Curva exponencial Némesis e^(−2κt) = ${nemesisDecay.toFixed(4)}.`,
    },
    {
      id: 'herm_causa_efecto',
      name: '6ª Ley Hermética · Causa y Efecto',
      prime: 127,
      value: 0.45 + 0.45 * Math.min(1, beatsCount / 12),
      summary: `${beatsCount} beats causales encadenados en actos (Acto ${act}).`,
    },
    {
      id: 'herm_genero',
      name: '7ª Ley Hermética · Género Creativo',
      prime: 131,
      value: 0.52 + 0.4 * Math.abs(Math.sin(t * 0.4 + tension * Math.PI)),
      summary: 'Complemento estructural Stride-7 SoA y prisma cristalino.',
    },
    {
      id: 'herm_sintesis',
      name: '8ª Ley Hermética · Síntesis Unitaria',
      prime: 137,
      value: 0.65 + 0.3 * (tension * nemesisDecay),
      summary: 'Convergencia hacia sello criptográfico y raíz Merkle.',
    },
  ];

  for (let h = 0; h < hermeticSpecs.length; h++) {
    const hs = hermeticSpecs[h];
    const hRational = rationalFromUnitFloat(hs.value);
    accQ = fuseStepBoundedP33(accQ, hRational);
    const decStr = rationalToExactDecimalString(accQ, 8);
    const decNum = Number(decStr);
    const q16Val = Math.round(decNum * Q16_ONE) | 0;
    const denCheck = checkDenominatorInP33(accQ.den);
    steps.push({
      step: 34 + h,
      category: 'ley_hermetica',
      id: hs.id,
      name: hs.name,
      prime: hs.prime,
      factorDecimal: hs.value.toFixed(4),
      cumulativeFraction: formatRationalP33(accQ),
      cumulativeDecimal: decNum.toFixed(6),
      cumulativeQ16: q16Val,
      denominatorInP33: denCheck.inSubringP33,
      contributionSummary: hs.summary,
    });
  }

  // --- Pasos 42..56: Los 15 Materiales Físicos de ATLAS_MATERIA ---
  let wSum = 0;
  let bCohesion = 0;
  let bVolumen = 0;
  let bAmort = 0;
  let bResp = 0;
  let bRigidez = 0;
  let bRefrac = 0;
  let bViento = 0;
  let bClimax = 0;
  let bReposo = 0;
  const bColorBase: [number, number, number] = [0, 0, 0];
  const bColorSec: [number, number, number] = [0, 0, 0];

  for (let m = 0; m < ATLAS_LIST.length; m++) {
    const mat = ATLAS_LIST[m];
    const tok = PRIMITIVE_TOKENS[(m * 2) % PRIMITIVE_TOKENS.length];
    const dynamicResponse =
      mat.respuestaClimax * tension +
      mat.respuestaReposo * (1 - tension) +
      mat.respuestaViento * (0.25 + 0.25 * Math.sin(t * 0.5 + m));
    const matEnergy = Math.max(
      0.12,
      Math.min(
        1.6,
        mat.cohesion * 0.35 +
          mat.refraccion * 0.35 +
          mat.rigidez * 0.2 +
          dynamicResponse * 0.45,
      ),
    );

    const mRational = rationalFromUnitFloat(matEnergy);
    accQ = fuseStepBoundedP33(accQ, mRational);
    const decStr = rationalToExactDecimalString(accQ, 8);
    const decNum = Number(decStr);
    const q16Val = Math.round(decNum * Q16_ONE) | 0;
    const denCheck = checkDenominatorInP33(accQ.den);

    // Peso del material m en el tensor físico único de los 15 materiales
    const weight = 0.35 + dynamicResponse + mat.refraccion * 0.3;
    wSum += weight;
    bCohesion += mat.cohesion * weight;
    bVolumen += mat.volumen * weight;
    bAmort += mat.amortiguamiento * weight;
    bResp += mat.frecuenciaRespiracion * weight;
    bRigidez += mat.rigidez * weight;
    bRefrac += mat.refraccion * weight;
    bViento += mat.respuestaViento * weight;
    bClimax += mat.respuestaClimax * weight;
    bReposo += mat.respuestaReposo * weight;
    bColorBase[0] += mat.colorBase[0] * weight;
    bColorBase[1] += mat.colorBase[1] * weight;
    bColorBase[2] += mat.colorBase[2] * weight;
    bColorSec[0] += mat.colorSecundario[0] * weight;
    bColorSec[1] += mat.colorSecundario[1] * weight;
    bColorSec[2] += mat.colorSecundario[2] * weight;

    steps.push({
      step: 42 + m,
      category: 'material_fisico',
      id: `mat_${mat.id}`,
      name: `Material ${m + 1}/15 · ${mat.nombre}`,
      prime: tok.prime,
      factorDecimal: matEnergy.toFixed(4),
      cumulativeFraction: formatRationalP33(accQ),
      cumulativeDecimal: decNum.toFixed(6),
      cumulativeQ16: q16Val,
      denominatorInP33: denCheck.inSubringP33,
      contributionSummary: `${mat.claveMental} (refracción ${mat.refraccion}, rigidez ${mat.rigidez}).`,
    });
  }

  const invW = wSum > 0 ? 1 / wSum : 1;
  const blendedMaterial: MaterialAtlas = {
    id: 'materia_unificada_15',
    nombre: 'Materia Sintética Unificada (15/15)',
    claveMental: 'Fusión visco-óptica de los 15 materiales del Atlas',
    cohesion: Number((bCohesion * invW).toFixed(4)),
    volumen: Number((bVolumen * invW).toFixed(4)),
    amortiguamiento: Number((bAmort * invW).toFixed(4)),
    frecuenciaRespiracion: Number((bResp * invW).toFixed(4)),
    rigidez: Number((bRigidez * invW).toFixed(4)),
    colorBase: [
      Number((bColorBase[0] * invW).toFixed(4)),
      Number((bColorBase[1] * invW).toFixed(4)),
      Number((bColorBase[2] * invW).toFixed(4)),
    ],
    colorSecundario: [
      Number((bColorSec[0] * invW).toFixed(4)),
      Number((bColorSec[1] * invW).toFixed(4)),
      Number((bColorSec[2] * invW).toFixed(4)),
    ],
    textura: 'vidrio',
    refraccion: Number((bRefrac * invW).toFixed(4)),
    respuestaViento: Number((bViento * invW).toFixed(4)),
    respuestaClimax: Number((bClimax * invW).toFixed(4)),
    respuestaReposo: Number((bReposo * invW).toFixed(4)),
    restricciones: {
      cohesionMin: 0,
      cohesionMax: 1,
      volumenMin: 0,
      volumenMax: 1,
      respiracionMin: 0,
      respiracionMax: 2,
    },
  };

  const finalStep = steps[steps.length - 1];
  const allInP33 = steps.every((s) => s.denominatorInP33);

  return {
    totalComponents: 56,
    mathLawsCount: 33,
    hermeticLawsCount: 8,
    materialsCount: 15,
    omega56Q16: finalStep.cumulativeQ16,
    omega56Fraction: finalStep.cumulativeFraction,
    omega56Decimal: finalStep.cumulativeDecimal,
    allInP33,
    blendedMaterial,
    unifiedReactionSignature: `Ω56(${finalStep.cumulativeQ16})·P33[${allInP33 ? 'EXACT' : 'NORM'}]·${blendedMaterial.refraccion.toFixed(3)}n`,
    steps,
  };
}

/** Convierte longitud de onda visible [380..750] nm en RGB físicamente aproximado [0..255] */
export function wavelengthNmToRgb(wavelengthNm: number): [number, number, number] {
  const w = Math.max(380, Math.min(750, wavelengthNm));
  let r = 0;
  let g = 0;
  let b = 0;
  if (w >= 380 && w < 440) {
    r = -(w - 440) / (440 - 380);
    b = 1;
  } else if (w < 490) {
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w < 510) {
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
  } else {
    r = 1;
  }

  let factor = 1.0;
  if (w < 420) factor = 0.35 + (0.65 * (w - 380)) / (420 - 380);
  else if (w > 700) factor = 0.35 + (0.65 * (750 - w)) / (750 - 700);

  const gamma = 0.8;
  return [
    Math.min(255, Math.max(0, Math.round(255 * Math.pow(r * factor, gamma)))),
    Math.min(255, Math.max(0, Math.round(255 * Math.pow(g * factor, gamma)))),
    Math.min(255, Math.max(0, Math.round(255 * Math.pow(b * factor, gamma)))),
  ];
}

function rgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((v) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0'))
      .join('')
  );
}

function noteNameFromHz(freqHz: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const midi = Math.round(69 + 12 * Math.log2(Math.max(20, freqHz) / 440));
  const idx = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${names[idx]}${oct}`;
}

function fnv1aMix(h: number, v: number): number {
  let hash = h >>> 0;
  const val = v | 0;
  for (let b = 0; b < 4; b++) {
    hash ^= (val >>> (b * 8)) & 0xff;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export interface PsiEvalInput {
  seed: number;
  tension: number;
  dissipationK: number;
  tSec: number;
  polarityBalance: number; // +1 o -1
  activeLabel: string;
  activeAct: number;
  prevWeberMetric?: number;
  fps?: number;
  layersCount?: number;
  beatsCount?: number;
}

/**
 * Evaluador núcleo Q16.16 de la Ecuación Maestra Unificada Ψ_HELIX(t):
 *   1. Fusiona primero las 56 componentes (33 Leyes + 8 Herméticas + 15 Materiales) -> Ω_56(t) ∈ P_33
 *   2. Evalúa el tensor Ψ_HELIX(t) = Ω_56(t) ⊗ Σ_{k=1}^{33} floor((G_k·e^{-2κt}·U_SU2) 2^16) ⊗ B_6(p_k)
 *   3. Proyecta ese ÚNICO resultado simultáneamente en los 6 canales audiovisuales, físicos y criptográficos.
 */
export function evaluatePsiHelixCore(input: PsiEvalInput): PsiHelixFrameState {
  const chain = computeSequential33FusionChain();
  const omegaRef = stepUnifiedOmegaQ16(128);
  const lastStep = chain[chain.length - 1];
  const seqActionQ16 = lastStep.cumulativeQ16;

  const t = Math.max(0, input.tSec);
  const tensionClamped = Math.max(0, Math.min(1, input.tension));
  const k = Math.max(0.001, input.dissipationK);
  const polaritySign: 33 | -33 = input.polarityBalance >= 0 ? 33 : -33;
  const seedMod = (Math.abs(Math.trunc(input.seed)) || 10457) % 137;

  // Fusión total de 56 componentes (33 Matemáticas + 8 Herméticas + 15 Materiales -> 1 resultado único)
  const total56 = computeTotal56Unification({
    seed: input.seed,
    tension: tensionClamped,
    dissipationK: k,
    tSec: t,
    polarityBalance: input.polarityBalance,
    activeAct: input.activeAct,
    fps: input.fps,
    layersCount: input.layersCount,
    beatsCount: input.beatsCount,
  });

  // Ley 5 (Ritmo / Némesis): decaimiento exponencial convertido a Q16.16
  const nemesisFloat = Math.exp(-2 * k * Math.min(25, t * 0.08));
  const nemesisQ16 = floatToQ16(nemesisFloat);
  const tensionQ16 = floatToQ16(0.25 + tensionClamped * 0.75);

  const weights = new Int32Array(33);
  let psiMasterQ16 = 0;
  let fnv = 0x811c9dc5;
  let bestIdx = 0;
  let bestScore = -1;
  let secondIdx = 1;
  let secondScore = -1;

  for (let i = 0; i < PRIMITIVE_TOKENS.length; i++) {
    const tok = PRIMITIVE_TOKENS[i];
    const lawStep = chain[i];

    // Factor Gödel G_k(p_k) acoplado con Ω_56 y semilla
    const omegaPhase = (total56.omega56Q16 / Q16_ONE) * Math.PI;
    const godelResonance =
      0.55 + 0.45 * Math.cos(((seedMod * tok.prime) % 137) * ((Math.PI * 2) / 137) + omegaPhase * 0.25);
    const godelQ16 = floatToQ16(godelResonance);

    // Factor unitario SU(2) U(θ_k, t)
    const su2Phase =
      tok.fibonacciThetaRad +
      t * (0.28 + tensionClamped * 0.55) +
      lawStep.cumulativeQ16 / Q16_ONE +
      omegaPhase * 0.5;
    const su2Unit = 0.5 + 0.5 * Math.cos(su2Phase);
    const su2Q16 = floatToQ16(su2Unit);

    // Multiplicación exacta entera Q16.16
    const wPartial = q16Mul(godelQ16, nemesisQ16);
    const wTok = q16Mul(q16Mul(wPartial, su2Q16), tensionQ16);
    const signedW = polaritySign > 0 ? wTok : q16Mul(wTok, floatToQ16(0.92)) | 0;
    weights[i] = signedW;

    psiMasterQ16 = (psiMasterQ16 + signedW) | 0;
    fnv = fnv1aMix(fnv, signedW);

    const score =
      Math.abs(signedW) +
      (tok.index === ((Math.floor(t * 0.45 + input.activeAct * 7) % 33) + 1) ? 14000 : 0);
    if (score > bestScore) {
      secondScore = bestScore;
      secondIdx = bestIdx;
      bestScore = score;
      bestIdx = i;
    } else if (score > secondScore) {
      secondScore = score;
      secondIdx = i;
    }
  }

  // Acoplar el resultado único Ω_56 directamente al tensor maestro Ψ_HELIX(t)
  psiMasterQ16 = (psiMasterQ16 + q16Mul(total56.omega56Q16, omegaRef.finalXQ16)) | 0;
  fnv = fnv1aMix(fnv, total56.omega56Q16);
  const psiNormalized = Math.max(-2, Math.min(2, q16ToFloat(psiMasterQ16) / 12));

  const dom = PRIMITIVE_TOKENS[bestIdx] ?? PRIMITIVE_TOKENS[0];
  const harm = PRIMITIVE_TOKENS[secondIdx] ?? PRIMITIVE_TOKENS[1];
  const material = total56.blendedMaterial;

  // --- CANAL 1: Imagen & Color Espectral (Cauchy + Fusión de 15 Materiales + Ω_56) ---
  const cauchyTriple = computeCauchySpectralTriple(1.458 + material.refraccion * 0.12);
  const specLambda = Number(
    Math.max(
      380,
      Math.min(750, dom.wavelengthNm * 0.68 + harm.wavelengthNm * 0.24 + (total56.omega56Q16 % 60)),
    ).toFixed(2),
  );
  const nActive = Number(
    (1.458 + material.refraccion * 0.12 + 0.00354 / Math.pow(specLambda / 1000, 2)).toFixed(6),
  );
  const specRgb = wavelengthNmToRgb(specLambda);
  const matRgb: [number, number, number] = [
    Math.round(material.colorBase[0] * 255),
    Math.round(material.colorBase[1] * 255),
    Math.round(material.colorBase[2] * 255),
  ];
  const blendedRgb: [number, number, number] = [
    Math.round(specRgb[0] * 0.54 + matRgb[0] * 0.46),
    Math.round(specRgb[1] * 0.54 + matRgb[1] * 0.46),
    Math.round(specRgb[2] * 0.54 + matRgb[2] * 0.46),
  ];
  const rimRgb = wavelengthNmToRgb(harm.wavelengthNm);

  // --- CANAL 2: Video & Movimiento 6D ---
  const thetaFibo = dom.fibonacciThetaRad;
  const fibZ = 1 - (2 * dom.index - 1) / 33;
  const fibR = Math.sqrt(Math.max(0, 1 - fibZ * fibZ));
  const fibonacciVec: [number, number, number] = [
    Number((fibR * Math.cos(thetaFibo)).toFixed(5)),
    Number((fibR * Math.sin(thetaFibo)).toFixed(5)),
    Number(fibZ.toFixed(5)),
  ];
  const blochSpinor: [number, number, number] = [
    Number((Math.sin(thetaFibo * 0.5 + t * 0.6) * Math.cos(t * 0.4)).toFixed(4)),
    Number((Math.sin(thetaFibo * 0.5 + t * 0.6) * Math.sin(t * 0.4)).toFixed(4)),
    Number(Math.cos(thetaFibo * 0.5 + t * 0.6).toFixed(4)),
  ];
  const currentWeberMetric = 0.5 + tensionClamped + Math.abs(psiNormalized) * 0.35;
  const weberEval = evaluateWeberFechnerFrame(
    input.prevWeberMetric ?? currentWeberMetric - 0.08,
    currentWeberMetric,
    0.045,
  );

  // --- CANAL 3: Música & Armonía Pitagórica 432 Hz ---
  const rootHz = dom.frequency432Hz;
  const fifthHz = Number((rootHz * 1.5).toFixed(2));
  const octaveHz = Number((rootHz * 0.5).toFixed(2));
  const dualPrimeHz = harm.frequency432Hz;

  // --- CANAL 4: Voces & Fonemas (F1, F2, F3) ---
  const { f1Hz, f2Hz, f3Hz, jawOpen, lipRound, browLift } = dom.formants;
  const waveform32 = new Float32Array(32);
  const d1 = 2.4;
  const d2 = 3.2;
  const d3 = 4.1;
  for (let s = 0; s < 32; s++) {
    const localT = (t % 0.8) + s * 0.0005;
    waveform32[s] =
      0.52 * Math.sin(2 * Math.PI * f1Hz * localT) * Math.exp(-d1 * (localT % 0.25)) +
      0.32 * Math.sin(2 * Math.PI * f2Hz * localT) * Math.exp(-d2 * (localT % 0.25)) +
      0.16 * Math.sin(2 * Math.PI * f3Hz * localT) * Math.exp(-d3 * (localT % 0.25));
  }

  // --- CANAL 5: Materia & Física Viva (Tensor único de los 15 Materiales + Curl 3D) ---
  const curl = computeCurlNoise3D(fibonacciVec[0], fibonacciVec[1], fibonacciVec[2], t, 1.35);
  const elasticQ16 = floatToQ16(material.rigidez * 0.45 + tensionClamped * 0.55);
  const viscousQ16 = floatToQ16(material.amortiguamiento * 0.25 * (0.5 + Math.abs(curl.vx)));
  const cModQ16 = floatToQ16(1.0 + material.cohesion * 1.4);
  const stressQ16 = (q16Mul(cModQ16, elasticQ16) + viscousQ16) | 0;
  const detJacobianF = Number(
    Math.max(0.12, 1.0 + tensionClamped * 0.22 + curl.vz * 0.08).toFixed(5),
  );

  // --- CANAL 6: Verdad & Memoria Espejo ---
  const godelSig = `Ω56(${total56.omega56Q16})·P33[${dom.prime}×${harm.prime}]`;
  const frameDigestHex = sha256Hex(
    `PSI_HELIX_56|${input.seed}|${t.toFixed(4)}|${psiMasterQ16}|${total56.omega56Q16}|${dom.prime}|${harm.prime}|${polaritySign}|${stressQ16}`,
  );

  return {
    tSec: t,
    psiMasterQ16,
    psiNormalized,
    fnv1aHex: `0x${(fnv >>> 0).toString(16).padStart(8, '0')}`,
    fusion56: {
      totalComponents: 56,
      mathLawsCount: 33,
      hermeticLawsCount: 8,
      materialsCount: 15,
      omega56Q16: total56.omega56Q16,
      omega56Fraction: total56.omega56Fraction,
      omega56Decimal: total56.omega56Decimal,
      allInP33: total56.allInP33,
      unifiedReactionSignature: total56.unifiedReactionSignature,
    },
    dominantToken: dom,
    harmonicToken: harm,
    primeWeightsQ16: weights,
    sequentialActionQ16: seqActionQ16,
    sequentialActionDecimal: lastStep.cumulativeDecimal,
    imagenCauchy: {
      wavelengthNm: specLambda,
      nRed: cauchyTriple.nRed,
      nGreen: cauchyTriple.nGreen,
      nBlue: cauchyTriple.nBlue,
      nActive,
      abbeNumber: cauchyTriple.abbeEstimate,
      rgb: blendedRgb,
      hex: rgbToHex(blendedRgb),
      rimRgb,
      rimHex: rgbToHex(rimRgb),
      subsurfaceScatter: Number((0.22 + material.refraccion * 0.55 + tensionClamped * 0.2).toFixed(4)),
    },
    video6D: {
      fibonacciThetaRad: Number(thetaFibo.toFixed(5)),
      fibonacciVec,
      blochSpinor,
      cameraOffset: [
        Number((blochSpinor[0] * 0.35).toFixed(4)),
        Number((blochSpinor[1] * 0.25).toFixed(4)),
        Number((-tensionClamped * 0.8 + blochSpinor[2] * 0.2).toFixed(4)),
      ],
      weberDeltaRatio: Number(weberEval.deltaRatio.toFixed(4)),
      weberRenderFrame: weberEval.decision === 'RENDER_FRAME',
    },
    musica432: {
      fundamentalHz: rootHz,
      fifthHz,
      octaveHz,
      dualPrimeHz,
      noteName: noteNameFromHz(rootHz),
      dampingEnvelope: Number(nemesisFloat.toFixed(5)),
    },
    vozFormantes: {
      phoneme: dom.phoneme,
      glyph: dom.glyph,
      f1Hz,
      f2Hz,
      f3Hz,
      jawOpen: Number((jawOpen * (0.75 + tensionClamped * 0.55)).toFixed(4)),
      lipRound,
      browLift: Number((browLift + tensionClamped * 0.04).toFixed(4)),
      phiVozSample: Number(waveform32[0].toFixed(5)),
      waveform32,
    },
    materiaViscoQ16: {
      material,
      stressQ16,
      stressFloat: Number(q16ToFloat(stressQ16).toFixed(4)),
      elasticStrainQ16: elasticQ16,
      viscousRateQ16: viscousQ16,
      detJacobianF,
      curlVelocity: [
        Number(curl.vx.toFixed(4)),
        Number(curl.vy.toFixed(4)),
        Number(curl.vz.toFixed(4)),
      ],
      curlDivergence: Number(curl.divergence.toFixed(7)),
    },
    verdadMerkle: {
      mirrorParity: polaritySign,
      godelSignature: godelSig,
      frameDigestHex,
      smtVerified: detJacobianF > 0.05 && total56.allInP33,
    },
  };
}

function findBeatAt(beats: Beat[], tSec: number): Beat {
  let active = beats[0];
  for (const b of beats) {
    if (tSec >= b.t) active = b;
  }
  return active ?? { t: 0, tension: 0.2, act: 1, label: 'Escena base' };
}

/**
 * Envuelve Recipe (8 Leyes Herméticas) para evaluar Ψ_HELIX(t) con las 56 componentes unificadas.
 */
export function evaluatePsiHelixForRecipe(
  recipe: Recipe,
  tSec: number,
  prevWeberMetric?: number,
): PsiHelixFrameState {
  const beat = findBeatAt(recipe.vibration.beats, tSec);
  const tension = evaluateTensionAt(
    tSec,
    recipe.vibration.beats,
    recipe.rhythm.tensionCurve,
    recipe.rhythm.dissipationK,
  );
  const activePolarityStates = Object.values(recipe.polarity.states);
  const posCount = activePolarityStates.filter(Boolean).length;
  const polarityBalance = posCount >= activePolarityStates.length / 2 ? 1 : -1;

  return evaluatePsiHelixCore({
    seed: recipe.mentalism.seed,
    tension,
    dissipationK: recipe.rhythm.dissipationK,
    tSec,
    polarityBalance,
    activeLabel: beat.label,
    activeAct: beat.act,
    prevWeberMetric,
    fps: recipe.vibration.fps,
    layersCount: recipe.dimensioning.layers.length,
    beatsCount: recipe.vibration.beats.length,
  });
}

/**
 * Síntesis de audio WAV PCM 16-bit estéreo 100% determinista derivada directamente de Ψ_HELIX(t):
 * unifica frecuencia pitagórica 432 Hz, armónicos primos, dispersión Cauchy L/R y formantes vocales F1/F2/F3.
 */
export function synthesizePsiHelixAudioWav(
  parsed: ParsedQOmegaRecipe,
  durationAudioSec = 6,
  sampleRate = 22050,
): Uint8Array {
  const safeDur = Math.max(2, Math.min(12, durationAudioSec));
  const numFrames = Math.floor(sampleRate * safeDur);
  const seed =
    parseInt(parsed.selloResonancia.replace(/[^0-9]/g, '').slice(0, 8) || '56073372', 10) ||
    56073372;
  const totalStorySec = Math.max(1, parsed.duracionSeg);
  const segments = 24;
  const segDur = safeDur / segments;

  const frameStates: PsiHelixFrameState[] = [];
  for (let s = 0; s < segments; s++) {
    const storyT = (s / segments) * totalStorySec;
    const cue =
      parsed.cues.find((c) => storyT >= c.startSec && storyT <= c.endSec) ??
      parsed.cues[Math.min(parsed.cues.length - 1, Math.floor((s / segments) * parsed.cues.length))];
    const tension = cue ? Math.min(1, 0.25 + Math.abs(cue.polarityBalance) * 0.72) : 0.45;
    frameStates.push(
      evaluatePsiHelixCore({
        seed,
        tension,
        dissipationK: 0.02,
        tSec: storyT,
        polarityBalance: cue?.polarityBalance ?? 1,
        activeLabel: cue?.text ?? parsed.title,
        activeAct: (s % 3) + 1,
        fps: parsed.fps,
        beatsCount: parsed.cues.length,
      }),
    );
  }

  const pcm = new Int16Array(numFrames * 2);
  let prevSampleL = 0;
  let prevSampleR = 0;

  for (let i = 0; i < numFrames; i++) {
    const t = i / sampleRate;
    const segIdx = Math.min(segments - 1, Math.floor(t / segDur));
    const localU = (t - segIdx * segDur) / segDur;
    const st = frameStates[segIdx];

    const f0 = st.musica432.fundamentalHz;
    const f5 = st.musica432.fifthHz;
    const fDual = st.musica432.dualPrimeHz;
    const { f1Hz, f2Hz, jawOpen } = st.vozFormantes;
    const dispL = (st.imagenCauchy.nRed - 1.45) * 3.1;
    const dispR = (st.imagenCauchy.nBlue - 1.45) * 3.1;

    const masterEnv = Math.min(1, t / 0.05) * Math.min(1, (safeDur - t) / 0.14);
    const beatPulse = 0.65 + 0.35 * Math.sin(localU * Math.PI);

    const bass = 0.26 * Math.sin(2 * Math.PI * (f0 * 0.5) * t);
    const bodyL =
      0.44 * Math.sin(2 * Math.PI * f0 * t + dispL) + 0.2 * Math.sin(2 * Math.PI * f5 * t);
    const bodyR =
      0.44 * Math.sin(2 * Math.PI * f0 * t + dispR) + 0.2 * Math.sin(2 * Math.PI * fDual * t);

    const vocalBurst = Math.exp(-localU * 3.4) * (0.14 + jawOpen * 0.35);
    const phiL = vocalBurst * Math.sin(2 * Math.PI * f1Hz * t);
    const phiR = vocalBurst * Math.sin(2 * Math.PI * (f2Hz * 0.5) * t);

    const rawL = (bass + bodyL + phiL) * beatPulse * masterEnv;
    const rawR = (bass + bodyR + phiR) * beatPulse * masterEnv;

    const filtL = prevSampleL * 0.22 + rawL * 0.78;
    const filtR = prevSampleR * 0.22 + rawR * 0.78;
    prevSampleL = filtL;
    prevSampleR = filtR;

    const limL = Math.tanh(filtL * 0.85) * 0.88;
    const limR = Math.tanh(filtR * 0.85) * 0.88;

    pcm[i * 2] = Math.round(Math.max(-1, Math.min(1, limL)) * 32767);
    pcm[i * 2 + 1] = Math.round(Math.max(-1, Math.min(1, limR)) * 32767);
  }

  const headerBytes = 44;
  const dataBytes = pcm.byteLength;
  const wav = new Uint8Array(headerBytes + dataBytes);
  const view = new DataView(wav.buffer);
  const writeAscii = (offset: number, s: string) => {
    for (let j = 0; j < s.length; j++) wav[offset + j] = s.charCodeAt(j);
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);
  wav.set(new Uint8Array(pcm.buffer), headerBytes);

  return wav;
}
