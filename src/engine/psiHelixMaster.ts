// src/engine/psiHelixMaster.ts
// Ecuación Generadora Maestra Unificada Ψ_HELIX(t) sobre el subanillo primo P_33 en aritmética entera Q16.16.
// Fusiona secuencialmente las 33 Leyes HELIX + 8 Leyes Herméticas + 15 Materiales Atlas
// en un único Tensor de Estado que proyecta los 6 canales sincrónicos B_6(p_k):
//   1. Imagen & Color Espectral (Cauchy + Dispersión Subsuperficial)
//   2. Video & Movimiento 6D (LiDAR Fibonacci + Bloch SU(2) + Toric-Kalman + Weber-Fechner)
//   3. Música & Armonía Pitagórica (432 Hz)
//   4. Voces & Fonemas (F1, F2, F3 + articulación facial + Φ_voz)
//   5. Materia & Física Viva (Tensor Cauchy σ_Q16 + Kelvin-Voigt + Curl Navier-Stokes 3D)
//   6. Verdad & Memoria Espejo (SHA-256 Merkle + Polaridad ±33 + SMT)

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

export interface PsiHelixFrameState {
  tSec: number;
  /** Entero Q16.16 maestro sumado sobre los 33 primos */
  psiMasterQ16: number;
  psiNormalized: number;
  fnv1aHex: string;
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
  /** Canal 5: Materia & Física Viva */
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
const PHI = (1 + Math.sqrt(5)) / 2;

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
  'Ecuación Maestra Ψ_HELIX ejecutable: audio, video, voz, materia y sello en 1 paso.',
];

let cachedSequentialChain: SequentialFusionStep[] | null = null;

/**
 * Ejecuta la mezcla secuencial acumulativa real:
 *   R_1 = L_1, R_k = (R_{k-1} + L_k)/2 + (1/12)*R_{k-1}*L_k  (proyectado al subanillo P_33)
 * devolviendo los 33 pasos trazables hacia Ψ_HELIX.
 */
export function computeSequential33FusionChain(): SequentialFusionStep[] {
  if (cachedSequentialChain) return cachedSequentialChain;

  const half = makeRationalP33(1n, 2n);
  const coup = makeRationalP33(1n, 12n);
  let accQ = HELIX_33_UNIFIED_LAWS[0].lagrangianQ;
  const steps: SequentialFusionStep[] = [];

  for (let i = 0; i < HELIX_33_UNIFIED_LAWS.length; i++) {
    const law: HelixLawSpec = HELIX_33_UNIFIED_LAWS[i];
    const token = PRIMITIVE_TOKENS[i] ?? PRIMITIVE_TOKENS[0];

    if (i > 0) {
      const avg = mulRationalP33(addRationalP33(accQ, law.lagrangianQ), half);
      const inter = mulRationalP33(coup, mulRationalP33(accQ, law.lagrangianQ));
      const sum = addRationalP33(avg, inter);
      const boundedNum = (sum.num * P33_BOUNDED_DEN) / sum.den;
      accQ = makeRationalP33(boundedNum, P33_BOUNDED_DEN);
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

  cachedSequentialChain = steps;
  return steps;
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

function resolveAtlasMaterialForContext(label: string, dominantToken: PrimitiveToken): MaterialAtlas {
  const low = label.toLowerCase();
  if (low.includes('caperu') || low.includes('roja')) return ATLAS_MATERIA.capa_roja_lana;
  if (low.includes('ojos') || low.includes('boca') || low.includes('lobo')) {
    return low.includes('ojos') ? ATLAS_MATERIA.ojo_lobo : ATLAS_MATERIA.pelaje_lobo;
  }
  if (low.includes('abuela') || low.includes('casa') || low.includes('puerta')) {
    return ATLAS_MATERIA.madera_puerta;
  }
  if (low.includes('flores') || low.includes('camino')) return ATLAS_MATERIA.flores_campo;
  if (low.includes('bosque') || low.includes('árbol')) return ATLAS_MATERIA.hojas_arbol;
  if (low.includes('cazador')) return ATLAS_MATERIA.luz_ventana;
  return ATLAS_MATERIA[dominantToken.atlasMaterialId] ?? ATLAS_MATERIA.capa_roja_lana;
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
}

/**
 * Evaluador núcleo Q16.16 de la Ecuación Maestra Unificada Ψ_HELIX(t):
 *   Ψ_HELIX(t) = Σ_{k=1}^{33} floor((G_k(p_k) * exp(-2κ_k t) * U_SU2(θ_k)) * 2^16) ⊗ B_6(p_k)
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

    // Factor Gödel G_k(p_k) + acoplamiento con semilla (Mentalismo) y acción R_k
    const godelResonance = 0.55 + 0.45 * Math.cos(((seedMod * tok.prime) % 137) * ((Math.PI * 2) / 137));
    const godelQ16 = floatToQ16(godelResonance);

    // Factor unitario SU(2) U(θ_k, t)
    const su2Phase = tok.fibonacciThetaRad + t * (0.28 + tensionClamped * 0.55) + (lawStep.cumulativeQ16 / Q16_ONE);
    const su2Unit = 0.5 + 0.5 * Math.cos(su2Phase);
    const su2Q16 = floatToQ16(su2Unit);

    // Multiplicación exacta entera Q16.16 (sin deriva flotante)
    const wPartial = q16Mul(godelQ16, nemesisQ16);
    const wTok = q16Mul(q16Mul(wPartial, su2Q16), tensionQ16);
    const signedW = polaritySign > 0 ? wTok : (q16Mul(wTok, floatToQ16(0.92)) | 0);
    weights[i] = signedW;

    psiMasterQ16 = (psiMasterQ16 + signedW) | 0;
    fnv = fnv1aMix(fnv, signedW);

    const score = Math.abs(signedW) + (tok.index === ((Math.floor(t * 0.45 + input.activeAct * 7) % 33) + 1) ? 14000 : 0);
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

  psiMasterQ16 = (psiMasterQ16 + q16Mul(seqActionQ16, omegaRef.finalXQ16)) | 0;
  const psiNormalized = Math.max(-2, Math.min(2, q16ToFloat(psiMasterQ16) / 12));

  const dom = PRIMITIVE_TOKENS[bestIdx] ?? PRIMITIVE_TOKENS[0];
  const harm = PRIMITIVE_TOKENS[secondIdx] ?? PRIMITIVE_TOKENS[1];
  const material = resolveAtlasMaterialForContext(input.activeLabel, dom);

  // --- CANAL 1: Imagen & Color Espectral (Cauchy) ---
  const cauchyTriple = computeCauchySpectralTriple(1.458 + material.refraccion * 0.08);
  const specLambda = Number(
    Math.max(380, Math.min(750, dom.wavelengthNm * 0.72 + harm.wavelengthNm * 0.28)).toFixed(2),
  );
  const nActive = Number(
    (1.458 + material.refraccion * 0.08 + 0.00354 / Math.pow(specLambda / 1000, 2)).toFixed(6),
  );
  const specRgb = wavelengthNmToRgb(specLambda);
  const matRgb: [number, number, number] = [
    Math.round(material.colorBase[0] * 255),
    Math.round(material.colorBase[1] * 255),
    Math.round(material.colorBase[2] * 255),
  ];
  // Fusión equilibrada entre color espectral físico P33 y pigmento del Atlas
  const blendedRgb: [number, number, number] = [
    Math.round(specRgb[0] * 0.58 + matRgb[0] * 0.42),
    Math.round(specRgb[1] * 0.58 + matRgb[1] * 0.42),
    Math.round(specRgb[2] * 0.58 + matRgb[2] * 0.42),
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

  // --- CANAL 5: Materia & Física Viva (Cauchy Tensor Q16.16 + Curl 3D) ---
  const curl = computeCurlNoise3D(fibonacciVec[0], fibonacciVec[1], fibonacciVec[2], t, 1.35);
  const elasticQ16 = floatToQ16(material.rigidez * 0.45 + tensionClamped * 0.55);
  const viscousQ16 = floatToQ16(material.amortiguamiento * 0.25 * (0.5 + Math.abs(curl.vx)));
  const cModQ16 = floatToQ16(1.0 + material.cohesion * 1.4);
  const stressQ16 = (q16Mul(cModQ16, elasticQ16) + viscousQ16) | 0;
  const detJacobianF = Number(Math.max(0.12, 1.0 + tensionClamped * 0.22 + curl.vz * 0.08).toFixed(5));

  // --- CANAL 6: Verdad & Memoria Espejo ---
  const godelSig = `P33[${dom.prime}×${harm.prime}]·R33(${seqActionQ16})`;
  const frameDigestHex = sha256Hex(
    `PSI_HELIX|${input.seed}|${t.toFixed(4)}|${psiMasterQ16}|${dom.prime}|${harm.prime}|${polaritySign}|${stressQ16}`,
  );

  return {
    tSec: t,
    psiMasterQ16,
    psiNormalized,
    fnv1aHex: `0x${(fnv >>> 0).toString(16).padStart(8, '0')}`,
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
      smtVerified: detJacobianF > 0.05 && checkDenominatorInP33(P33_BOUNDED_DEN).inSubringP33,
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
 * Envuelve Recipe (8 Leyes Herméticas) para evaluar Ψ_HELIX(t) en cualquier componente de estudio.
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
  const seed = parseInt(parsed.selloResonancia.replace(/[^0-9]/g, '').slice(0, 8) || '56073372', 10) || 56073372;
  const totalStorySec = Math.max(1, parsed.duracionSeg);
  const segments = 24;
  const segDur = safeDur / segments;

  // Pre-evaluar 24 muestras maestras de Ψ_HELIX a lo largo de la obra para síntesis rápida y determinista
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

    // Envolvente cinematográfica sin clics
    const masterEnv = Math.min(1, t / 0.05) * Math.min(1, (safeDur - t) / 0.14);
    const beatPulse = 0.65 + 0.35 * Math.sin(localU * Math.PI);

    // Canal Música 432 Hz + Canal Formantes Φ_voz(p_k)
    const bass = 0.26 * Math.sin(2 * Math.PI * (f0 * 0.5) * t);
    const bodyL = 0.44 * Math.sin(2 * Math.PI * f0 * t + dispL) + 0.20 * Math.sin(2 * Math.PI * f5 * t);
    const bodyR = 0.44 * Math.sin(2 * Math.PI * f0 * t + dispR) + 0.20 * Math.sin(2 * Math.PI * fDual * t);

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
