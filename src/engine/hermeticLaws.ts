import { NativeSmtResult, solveSmtLib2Native } from '../utils/helixNativeSmt';
import { HermeticLawEvaluation, ParsedQOmegaRecipe } from './types';

/**
 * Genera el script verificable SMT-LIBv2 (`verificacion.smt2`) a partir de las 8 Leyes Herméticas
 * y las cotas del guion `.qomega`.
 */
export function buildHermeticSmtLib2(recipe: ParsedQOmegaRecipe, merkleWord32 = 0x56073372): string {
  const aspectRatioMilli = Math.round((recipe.width / Math.max(1, recipe.height)) * 1000);
  const contrastMilli = Math.round(recipe.polarityContrast * 1000);
  const cuesCount = recipe.cues.length;
  const maxCueEnd = recipe.cues.reduce((acc, c) => Math.max(acc, Math.round(c.endSec)), 0);
  const freqHz = Math.round(recipe.harmonicBaseHz);

  return [
    '; Cristal Comics - Verificacion Formal de las 8 Leyes Hermeticas (Sintergia)',
    '(set-logic QF_LIA)',
    '(declare-const law_mentalismo Int)',
    '(declare-const canvas_w Int)',
    '(declare-const canvas_h Int)',
    '(declare-const aspect_milli Int)',
    '(declare-const fps Int)',
    '(declare-const freq_hz Int)',
    '(declare-const contrast_milli Int)',
    '(declare-const frames_totales Int)',
    '(declare-const duracion_seg Int)',
    '(declare-const cues_count Int)',
    '(declare-const max_cue_end Int)',
    '(declare-const merkle_seal Int)',
    '',
    '; Ley 1 - Mentalismo: guion parseado sin errores y con intencion valida',
    `(assert (= law_mentalismo ${recipe.valid ? 1 : 0}))`,
    '(assert (= law_mentalismo 1))',
    '',
    '; Ley 2 - Correspondencia: proporcion 2D/3D determinista [320..3840] y relacion >= 1.2',
    `(assert (= canvas_w ${recipe.width}))`,
    `(assert (= canvas_h ${recipe.height}))`,
    `(assert (= aspect_milli ${aspectRatioMilli}))`,
    '(assert (>= canvas_w 320))',
    '(assert (<= canvas_w 3840))',
    '(assert (>= canvas_h 240))',
    '(assert (<= canvas_h 2160))',
    '(assert (>= aspect_milli 1200))',
    '(assert (<= aspect_milli 2400))',
    '',
    '; Ley 3 - Vibracion: frecuencia armonica positiva y FPS estandarizado',
    `(assert (= fps ${recipe.fps}))`,
    `(assert (= freq_hz ${freqHz}))`,
    '(assert (or (= fps 24) (= fps 30) (= fps 60)))',
    '(assert (>= freq_hz 60))',
    '(assert (<= freq_hz 1200))',
    '',
    '; Ley 4 - Polaridad: contraste luminico acotado [250..1000] milis',
    `(assert (= contrast_milli ${contrastMilli}))`,
    '(assert (>= contrast_milli 250))',
    '(assert (<= contrast_milli 1000))',
    '',
    '; Ley 5 - Ritmo: frames y duracion estrictamente positivos y finitos',
    `(assert (= frames_totales ${recipe.framesTotales}))`,
    `(assert (= duracion_seg ${recipe.duracionSeg}))`,
    '(assert (>= frames_totales 1))',
    '(assert (<= frames_totales 20000))',
    '(assert (>= duracion_seg 1))',
    '(assert (<= duracion_seg 3600))',
    '',
    '; Ley 6 - Causa y Efecto: toda escena esta acotada dentro de la duracion total',
    `(assert (= cues_count ${cuesCount}))`,
    `(assert (= max_cue_end ${maxCueEnd}))`,
    '(assert (>= cues_count 1))',
    '(assert (<= max_cue_end duracion_seg))',
    '',
    '; Ley 7 y 8 - Genero y Sintesis: sello de resonancia no nulo en anillo determinista',
    `(assert (= merkle_seal ${Math.max(1, Math.abs(merkleWord32) % 1_000_000)}))`,
    '(assert (> merkle_seal 0))',
    '(check-sat)',
    '(get-model)',
  ].join('\n');
}

export interface HermeticEvaluationSummary {
  laws: HermeticLawEvaluation[];
  allPassed: boolean;
  smt2: string;
  smtResult: NativeSmtResult;
  salida: 'sat' | 'unsat' | 'unknown';
}

/**
 * Evalúa las 8 Leyes Herméticas sobre el guion parseado y corre la verificación SMT-LIBv2.
 */
export function evaluateHermeticLaws(
  recipe: ParsedQOmegaRecipe,
  currentTimeSec = 0,
): HermeticEvaluationSummary {
  const maxCueEnd = recipe.cues.reduce((acc, c) => Math.max(acc, c.endSec), 0);
  const aspect = recipe.width / Math.max(1, recipe.height);

  // Verificar monotonicidad causal y ausencia de cues vacíos
  const causalOk =
    recipe.cues.length > 0 &&
    recipe.cues.every((c) => c.endSec > c.startSec && c.endSec <= recipe.duracionSeg);

  const avgPolarity =
    recipe.cues.length > 0
      ? recipe.cues.reduce((acc, c) => acc + Math.abs(c.polarityBalance), 0) / recipe.cues.length
      : 0;

  const currentCue =
    recipe.cues.find((c) => currentTimeSec >= c.startSec && currentTimeSec <= c.endSec) ??
    recipe.cues[0];

  const sealNumber = parseInt(recipe.selloResonancia.replace(/[^0-9]/g, '').slice(0, 8) || '56073372', 10);
  const smt2 = buildHermeticSmtLib2(recipe, sealNumber);
  const smtResult = solveSmtLib2Native(smt2);
  const salida: 'sat' | 'unsat' | 'unknown' =
    smtResult.status === 'SAT' ? 'sat' : smtResult.status === 'UNSAT' ? 'unsat' : 'unknown';

  const laws: HermeticLawEvaluation[] = [
    {
      id: 'mentalismo',
      index: 1,
      name: 'Mentalismo',
      principle: 'Todo acto escénico nace de un guion .qomega íntegro y sin ambigüedades.',
      passed: recipe.valid && recipe.title.length > 0,
      metricLabel: 'Diagnóstico léxico',
      metricValue: recipe.valid ? '0 errores' : `${recipe.errors.length} errores`,
      smtConstraint: '(= law_mentalismo 1)',
    },
    {
      id: 'correspondencia',
      index: 2,
      name: 'Correspondencia',
      principle: 'Proporción exacta entre el plano 2D Sintergia y el Teatro Dimensional 3D.',
      passed: aspect >= 1.2 && aspect <= 2.4 && recipe.width >= 320 && recipe.height >= 240,
      metricLabel: 'Proporción espacial',
      metricValue: `${recipe.width}×${recipe.height} (${aspect.toFixed(2)}:1)`,
      smtConstraint: '(and (>= aspect_milli 1200) (<= aspect_milli 2400))',
    },
    {
      id: 'vibracion',
      index: 3,
      name: 'Vibración',
      principle: 'Cada viñeta resuena a frecuencia armónica estable sincronizada al FPS.',
      passed:
        (recipe.fps === 24 || recipe.fps === 30 || recipe.fps === 60) &&
        recipe.harmonicBaseHz >= 60 &&
        recipe.harmonicBaseHz <= 1200,
      metricLabel: 'Frecuencia · FPS',
      metricValue: `${Math.round(currentCue?.harmonicHz ?? recipe.harmonicBaseHz)} Hz · ${recipe.fps} fps`,
      smtConstraint: '(or (= fps 24) (= fps 30) (= fps 60))',
    },
    {
      id: 'polaridad',
      index: 4,
      name: 'Polaridad',
      principle: 'Equilibrio dinámico entre luz clave áurea y sombra abisal de cada acto.',
      passed: recipe.polarityContrast >= 0.25 && recipe.polarityContrast <= 1.0,
      metricLabel: 'Contraste tonal',
      metricValue: `${Math.round(recipe.polarityContrast * 100)}% (Δ ${avgPolarity.toFixed(2)})`,
      smtConstraint: '(and (>= contrast_milli 250) (<= contrast_milli 1000))',
    },
    {
      id: 'ritmo',
      index: 5,
      name: 'Ritmo',
      principle: 'Cadencia determinista de cuadros totales y duración acotada.',
      passed: recipe.framesTotales >= 1 && recipe.framesTotales <= 20000 && recipe.duracionSeg >= 1,
      metricLabel: 'Ciclo de cuadros',
      metricValue: `${recipe.framesTotales} frames · ${recipe.duracionSeg}s`,
      smtConstraint: '(and (>= frames_totales 1) (<= frames_totales 20000))',
    },
    {
      id: 'causa_efecto',
      index: 6,
      name: 'Causa y Efecto',
      principle: 'Cada evento visual o sonoro responde a un cue acotado en el tiempo.',
      passed: causalOk,
      metricLabel: 'Cobertura causal',
      metricValue: `${recipe.cues.length} cues (máx ${maxCueEnd}s / ${recipe.duracionSeg}s)`,
      smtConstraint: '(<= max_cue_end duracion_seg)',
    },
    {
      id: 'genero',
      index: 7,
      name: 'Género Creativo',
      principle: 'Complemento entre estructura poligonal cristalina y trazo ilustrado.',
      passed: recipe.cues.every((c) => c.crystalFacetCount >= 4),
      metricLabel: 'Facetas del prisma',
      metricValue: `${currentCue?.crystalFacetCount ?? 8} facetas activas`,
      smtConstraint: '(>= cues_count 1)',
    },
    {
      id: 'sintesis',
      index: 8,
      name: 'Síntesis Merkle',
      principle: 'Convergencia del paquete .cristal en un sello único verificable SMT.',
      passed: salida === 'sat' && recipe.selloResonancia.length > 0,
      metricLabel: 'Sello · SMT',
      metricValue: `${recipe.selloResonancia} · ${salida.toUpperCase()}`,
      smtConstraint: '(> merkle_seal 0)',
    },
  ];

  return {
    laws,
    allPassed: laws.every((l) => l.passed) && salida === 'sat',
    smt2,
    smtResult,
    salida,
  };
}
