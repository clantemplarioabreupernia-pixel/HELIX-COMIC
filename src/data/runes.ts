import { derivePrimeColor } from '../utils/primeColor';

export type GrammaticalRole = 'Entidad' | 'Operación' | 'Modificador';

export type OsSubsystem =
  | 'Memoria'
  | 'Kernel'
  | 'Procesos'
  | 'Seguridad'
  | 'Entrada/Salida'
  | 'Planificador';

export interface PhonemeFormantsSpec {
  f1Hz: number;
  f2Hz: number;
  f3Hz: number;
  jawOpen: number;
  lipRound: number;
  browLift: number;
}

export interface PrimitiveToken {
  index: number;
  glyph: string;
  name: string;
  phoneme: string;
  prime: number;
  /** Frecuencia pitagórica normalizada sobre 432 Hz: f_k = 432 * p_k / 2^floor(log2(p_k)) */
  frequencyHz: number;
  frequency432Hz: number;
  /** Longitud de onda óptica Cauchy mapeada al espectro visible [380..750] nm */
  wavelengthNm: number;
  /** Índice de refracción Cauchy n(λ_k) = A + B/λ² + C/λ⁴ */
  cauchyRefractionIndex: number;
  /** Ángulo esférico LiDAR Fibonacci θ_k = (2π p_k / φ) mod 2π */
  fibonacciThetaRad: number;
  /** Formantes vocales bio-acústicos (F1, F2, F3) + articulación facial */
  formants: PhonemeFormantsSpec;
  /** Material físico acoplado de ATLAS_MATERIA */
  atlasMaterialId: string;
  meaning: string;
  role: GrammaticalRole;
  subsystem: OsSubsystem;
  osTag: string;
  colorHex: string;
  hueDeg: number;
  rgb: [number, number, number];
}

export type RuneToken = PrimitiveToken;

export interface HelixOperator {
  symbol: string;
  name: string;
  osMeaning: string;
  description: string;
}

export const HELIX_OPERATORS: HelixOperator[] = [
  {
    symbol: '⊕',
    name: 'Unión',
    osMeaning: 'Composición / Multiplexación de flujos',
    description: 'Combina dos operandos o recursos en una misma operación compuesta.',
  },
  {
    symbol: '⊗',
    name: 'Producto',
    osMeaning: 'Encadenamiento / Enlace estricto',
    description: 'Aplica una operación sobre un destino con herencia estricta de privilegios.',
  },
  {
    symbol: '⊖',
    name: 'Sustracción',
    osMeaning: 'Liberación / Revocación de recurso',
    description: 'Libera un segmento asignado o revoca un descriptor o permiso activo.',
  },
  {
    symbol: '⊡',
    name: 'Evaluación',
    osMeaning: 'Lectura / Aserción de invariante',
    description: 'Evalúa el registro resultante y verifica invariantes de estado del núcleo.',
  },
];

const PHI = (1 + Math.sqrt(5)) / 2;

export function computePythagorean432Hz(prime: number): number {
  const safePrime = Math.max(2, prime);
  const octPow = 1 << Math.floor(Math.log2(safePrime));
  return Number((432 * (safePrime / octPow)).toFixed(4));
}

export function computeC4HarmonicHz(prime: number): number {
  const safePrime = Math.max(2, prime);
  const octPow = 1 << Math.floor(Math.log2(safePrime));
  return Number((261.6256 * (safePrime / octPow)).toFixed(4));
}

export function computeVisibleWavelengthNm(prime: number): number {
  // Mapeo modular exacto sobre p_33 = 137 para garantizar λ_k ∈ [380, 750] nm
  const residue = (prime * 11) % 137;
  return Number((380 + (residue / 137) * 370).toFixed(2));
}

export function computeCauchyIndexAtNm(lambdaNm: number, A = 1.458, B = 0.00354, C = 0.00012): number {
  const um = Math.max(0.32, lambdaNm / 1000);
  const l2 = um * um;
  return Number((A + B / l2 + C / (l2 * l2)).toFixed(6));
}

const PHONEME_FORMANTS: Record<string, PhonemeFormantsSpec> = {
  '/f/': { f1Hz: 360, f2Hz: 1450, f3Hz: 2450, jawOpen: 0.08, lipRound: 0.18, browLift: 0.01 },
  '/u/': { f1Hz: 310, f2Hz: 870, f3Hz: 2250, jawOpen: 0.12, lipRound: 0.88, browLift: 0.02 },
  '/θ/': { f1Hz: 390, f2Hz: 1620, f3Hz: 2580, jawOpen: 0.10, lipRound: 0.12, browLift: 0.01 },
  '/o/': { f1Hz: 480, f2Hz: 960, f3Hz: 2380, jawOpen: 0.20, lipRound: 0.78, browLift: 0.02 },
  '/r/': { f1Hz: 420, f2Hz: 1380, f3Hz: 2050, jawOpen: 0.14, lipRound: 0.34, browLift: 0.015 },
  '/k/': { f1Hz: 330, f2Hz: 1780, f3Hz: 2640, jawOpen: 0.15, lipRound: 0.10, browLift: 0.02 },
  '/g/': { f1Hz: 315, f2Hz: 1710, f3Hz: 2560, jawOpen: 0.14, lipRound: 0.12, browLift: 0.01 },
  '/w/': { f1Hz: 300, f2Hz: 760, f3Hz: 2200, jawOpen: 0.11, lipRound: 0.92, browLift: 0.02 },
  '/h/': { f1Hz: 520, f2Hz: 1520, f3Hz: 2520, jawOpen: 0.19, lipRound: 0.16, browLift: 0.025 },
  '/n/': { f1Hz: 340, f2Hz: 1660, f3Hz: 2680, jawOpen: 0.10, lipRound: 0.14, browLift: 0.01 },
  '/i/': { f1Hz: 280, f2Hz: 2280, f3Hz: 3050, jawOpen: 0.09, lipRound: 0.04, browLift: 0.03 },
  '/j/': { f1Hz: 290, f2Hz: 2180, f3Hz: 2940, jawOpen: 0.10, lipRound: 0.08, browLift: 0.025 },
  '/ç/': { f1Hz: 330, f2Hz: 2090, f3Hz: 2890, jawOpen: 0.11, lipRound: 0.10, browLift: 0.02 },
  '/p/': { f1Hz: 350, f2Hz: 1120, f3Hz: 2310, jawOpen: 0.03, lipRound: 0.45, browLift: 0.01 },
  '/ks/': { f1Hz: 380, f2Hz: 1940, f3Hz: 2840, jawOpen: 0.12, lipRound: 0.15, browLift: 0.02 },
  '/s/': { f1Hz: 340, f2Hz: 1990, f3Hz: 3120, jawOpen: 0.07, lipRound: 0.08, browLift: 0.015 },
  '/t/': { f1Hz: 345, f2Hz: 1760, f3Hz: 2740, jawOpen: 0.09, lipRound: 0.10, browLift: 0.015 },
  '/b/': { f1Hz: 325, f2Hz: 1080, f3Hz: 2280, jawOpen: 0.04, lipRound: 0.42, browLift: 0.01 },
  '/e/': { f1Hz: 450, f2Hz: 2020, f3Hz: 2780, jawOpen: 0.17, lipRound: 0.08, browLift: 0.02 },
  '/m/': { f1Hz: 310, f2Hz: 1040, f3Hz: 2260, jawOpen: 0.02, lipRound: 0.52, browLift: 0.01 },
  '/l/': { f1Hz: 375, f2Hz: 1490, f3Hz: 2540, jawOpen: 0.13, lipRound: 0.20, browLift: 0.015 },
  '/ŋ/': { f1Hz: 365, f2Hz: 1320, f3Hz: 2420, jawOpen: 0.11, lipRound: 0.24, browLift: 0.01 },
  '/d/': { f1Hz: 335, f2Hz: 1690, f3Hz: 2660, jawOpen: 0.10, lipRound: 0.12, browLift: 0.015 },
  '/ø/': { f1Hz: 430, f2Hz: 1580, f3Hz: 2340, jawOpen: 0.16, lipRound: 0.68, browLift: 0.02 },
  '/ɑ/': { f1Hz: 740, f2Hz: 1180, f3Hz: 2510, jawOpen: 0.30, lipRound: 0.16, browLift: 0.03 },
  '/æ/': { f1Hz: 680, f2Hz: 1740, f3Hz: 2620, jawOpen: 0.27, lipRound: 0.08, browLift: 0.028 },
  '/y/': { f1Hz: 295, f2Hz: 1860, f3Hz: 2390, jawOpen: 0.10, lipRound: 0.82, browLift: 0.025 },
  '/io/': { f1Hz: 400, f2Hz: 1540, f3Hz: 2620, jawOpen: 0.19, lipRound: 0.48, browLift: 0.022 },
  '/ea/': { f1Hz: 590, f2Hz: 1680, f3Hz: 2690, jawOpen: 0.25, lipRound: 0.18, browLift: 0.025 },
  '/kw/': { f1Hz: 360, f2Hz: 980, f3Hz: 2320, jawOpen: 0.13, lipRound: 0.72, browLift: 0.02 },
  '/kˠ/': { f1Hz: 390, f2Hz: 1240, f3Hz: 2440, jawOpen: 0.15, lipRound: 0.30, browLift: 0.018 },
  '/gˠ/': { f1Hz: 370, f2Hz: 1190, f3Hz: 2410, jawOpen: 0.14, lipRound: 0.32, browLift: 0.018 },
  '/st/': { f1Hz: 355, f2Hz: 1880, f3Hz: 2980, jawOpen: 0.08, lipRound: 0.10, browLift: 0.02 },
};

const ATLAS_MATERIAL_CYCLE = [
  'capa_roja_lana',
  'piel_nina',
  'pelo_castano',
  'pelaje_lobo',
  'ojo_lobo',
  'dientes_lobo',
  'vestido_abuela',
  'madera_puerta',
  'tierra_bosque',
  'hojas_arbol',
  'tronco_arbol',
  'cielo_diafano',
  'luz_ventana',
  'cesta_mimbre',
  'flores_campo',
] as const;

type BaseTokenSeed = {
  index: number;
  glyph: string;
  name: string;
  phoneme: string;
  prime: number;
  meaning: string;
  role: GrammaticalRole;
  subsystem: OsSubsystem;
  osTag: string;
};

const BASE_TOKENS: BaseTokenSeed[] = [
  { index: 1, glyph: 'ᚠ', name: 'RES', phoneme: '/f/', prime: 2, meaning: 'Recurso base y segmento de memoria', role: 'Entidad', subsystem: 'Memoria', osTag: 'RES_MEM' },
  { index: 2, glyph: 'ᚢ', name: 'INI', phoneme: '/u/', prime: 3, meaning: 'Inicialización y arranque del núcleo', role: 'Operación', subsystem: 'Kernel', osTag: 'INIT_BOOT' },
  { index: 3, glyph: 'ᚦ', name: 'ACL', phoneme: '/θ/', prime: 5, meaning: 'Control de acceso y guarda de seguridad', role: 'Modificador', subsystem: 'Seguridad', osTag: 'GUARD_ACL' },
  { index: 4, glyph: 'ᚩ', name: 'STR', phoneme: '/o/', prime: 7, meaning: 'Flujo estándar de entrada y salida', role: 'Entidad', subsystem: 'Entrada/Salida', osTag: 'IO_STREAM' },
  { index: 5, glyph: 'ᚱ', name: 'RTE', phoneme: '/r/', prime: 11, meaning: 'Enrutamiento y despacho de ejecución', role: 'Operación', subsystem: 'Procesos', osTag: 'ROUTE_EXEC' },
  { index: 6, glyph: 'ᚳ', name: 'RUN', phoneme: '/k/', prime: 13, meaning: 'Ejecución activa de hilo de proceso', role: 'Operación', subsystem: 'Procesos', osTag: 'RUN_ACTIVE' },
  { index: 7, glyph: 'ᚷ', name: 'ALC', phoneme: '/g/', prime: 17, meaning: 'Asignación dinámica de memoria heap', role: 'Operación', subsystem: 'Memoria', osTag: 'ALLOC_GRANT' },
  { index: 8, glyph: 'ᚹ', name: 'NOM', phoneme: '/w/', prime: 19, meaning: 'Estado operativo nominal verificado', role: 'Modificador', subsystem: 'Kernel', osTag: 'OK_NOMINAL' },
  { index: 9, glyph: 'ᚻ', name: 'TRP', phoneme: '/h/', prime: 23, meaning: 'Interrupción y captura de excepción', role: 'Modificador', subsystem: 'Seguridad', osTag: 'INTERRUPT_TRAP' },
  { index: 10, glyph: 'ᚾ', name: 'PRI', phoneme: '/n/', prime: 29, meaning: 'Prioridad crítica en cola de planificación', role: 'Modificador', subsystem: 'Planificador', osTag: 'PRIORITY_REQ' },
  { index: 11, glyph: 'ᛁ', name: 'LCK', phoneme: '/i/', prime: 31, meaning: 'Bloqueo atómico de solo lectura', role: 'Modificador', subsystem: 'Memoria', osTag: 'FREEZE_LOCK' },
  { index: 12, glyph: 'ᛄ', name: 'EPC', phoneme: '/j/', prime: 37, meaning: 'Época y ciclo periódico del planificador', role: 'Entidad', subsystem: 'Planificador', osTag: 'CYCLE_EPOCH' },
  { index: 13, glyph: 'ᛇ', name: 'ROT', phoneme: '/ç/', prime: 41, meaning: 'Jerarquía raíz del sistema de archivos', role: 'Entidad', subsystem: 'Kernel', osTag: 'ROOT_TREE' },
  { index: 14, glyph: 'ᛈ', name: 'RND', phoneme: '/p/', prime: 43, meaning: 'Generación criptográfica de entropía', role: 'Operación', subsystem: 'Seguridad', osTag: 'ENTROPY_RAND' },
  { index: 15, glyph: 'ᛉ', name: 'SBX', phoneme: '/ks/', prime: 47, meaning: 'Aislamiento de ejecución en sandbox', role: 'Modificador', subsystem: 'Seguridad', osTag: 'SHIELD_SANDBOX' },
  { index: 16, glyph: 'ᛋ', name: 'CLK', phoneme: '/s/', prime: 53, meaning: 'Reloj maestro y gestión energética', role: 'Entidad', subsystem: 'Kernel', osTag: 'POWER_CLOCK' },
  { index: 17, glyph: 'ᛏ', name: 'EXT', phoneme: '/t/', prime: 59, meaning: 'Confirmación y código de salida cero', role: 'Modificador', subsystem: 'Procesos', osTag: 'COMMIT_EXIT0' },
  { index: 18, glyph: 'ᛒ', name: 'FRK', phoneme: '/b/', prime: 61, meaning: 'Bifurcación y creación de proceso hijo', role: 'Operación', subsystem: 'Procesos', osTag: 'FORK_SPAWN' },
  { index: 19, glyph: 'ᛖ', name: 'BUS', phoneme: '/e/', prime: 67, meaning: 'Transferencia síncrona por bus de datos', role: 'Operación', subsystem: 'Entrada/Salida', osTag: 'BUS_TRANSFER' },
  { index: 20, glyph: 'ᛗ', name: 'UID', phoneme: '/m/', prime: 71, meaning: 'Identidad de usuario y espacio de contexto', role: 'Entidad', subsystem: 'Seguridad', osTag: 'USER_UID' },
  { index: 21, glyph: 'ᛚ', name: 'PIP', phoneme: '/l/', prime: 73, meaning: 'Tubería y búfer de comunicación entre procesos', role: 'Entidad', subsystem: 'Entrada/Salida', osTag: 'PIPE_BUFFER' },
  { index: 22, glyph: 'ᛜ', name: 'EXP', phoneme: '/ŋ/', prime: 79, meaning: 'Expansión de límites del segmento heap', role: 'Operación', subsystem: 'Memoria', osTag: 'EXPAND_HEAP' },
  { index: 23, glyph: 'ᛞ', name: 'TCK', phoneme: '/d/', prime: 83, meaning: 'Cuanto temporal y marca de reloj', role: 'Entidad', subsystem: 'Planificador', osTag: 'TICK_TIME' },
  { index: 24, glyph: 'ᛟ', name: 'FSD', phoneme: '/ø/', prime: 89, meaning: 'Dominio de partición y espacio de nombres', role: 'Entidad', subsystem: 'Memoria', osTag: 'FS_DOMAIN' },
  { index: 25, glyph: 'ᚪ', name: 'PER', phoneme: '/ɑ/', prime: 97, meaning: 'Escritura síncrona y persistencia en disco', role: 'Modificador', subsystem: 'Kernel', osTag: 'HARD_PERSIST' },
  { index: 26, glyph: 'ᚫ', name: 'ECC', phoneme: '/æ/', prime: 101, meaning: 'Tolerancia a fallos y corrección de errores', role: 'Modificador', subsystem: 'Seguridad', osTag: 'RESILIENT_ECC' },
  { index: 27, glyph: 'ᚣ', name: 'PTR', phoneme: '/y/', prime: 103, meaning: 'Direccionamiento exacto de puntero', role: 'Operación', subsystem: 'Entrada/Salida', osTag: 'ADDR_TARGET' },
  { index: 28, glyph: 'ᛡ', name: 'DMN', phoneme: '/io/', prime: 107, meaning: 'Bucle continuo de servicio en segundo plano', role: 'Operación', subsystem: 'Planificador', osTag: 'LOOP_DAEMON' },
  { index: 29, glyph: 'ᛠ', name: 'FRE', phoneme: '/ea/', prime: 109, meaning: 'Liberación de memoria y recolección GC', role: 'Operación', subsystem: 'Memoria', osTag: 'FREE_GC' },
  { index: 30, glyph: 'ᛢ', name: 'WAK', phoneme: '/kw/', prime: 113, meaning: 'Señal de interrupción para activar servicio', role: 'Operación', subsystem: 'Kernel', osTag: 'SIGNAL_WAKE' },
  { index: 31, glyph: 'ᛣ', name: 'REG', phoneme: '/kˠ/', prime: 127, meaning: 'Registro de estado y telemetría interna', role: 'Entidad', subsystem: 'Kernel', osTag: 'STATE_REG' },
  { index: 32, glyph: 'ᛤ', name: 'KIL', phoneme: '/gˠ/', prime: 131, meaning: 'Terminación forzada y revocación inmediata', role: 'Operación', subsystem: 'Seguridad', osTag: 'KILL_ENFORCE' },
  { index: 33, glyph: 'ᛥ', name: 'ROM', phoneme: '/st/', prime: 137, meaning: 'Segmento inmutable de solo lectura', role: 'Modificador', subsystem: 'Memoria', osTag: 'IMMUTABLE_ROM' },
];

export const PRIMITIVE_TOKENS: PrimitiveToken[] = BASE_TOKENS.map((base) => {
  const color = derivePrimeColor(base.prime, 'golden', base.index - 1);
  const frequencyHz = computeC4HarmonicHz(base.prime);
  const frequency432Hz = computePythagorean432Hz(base.prime);
  const wavelengthNm = computeVisibleWavelengthNm(base.prime);
  const cauchyRefractionIndex = computeCauchyIndexAtNm(wavelengthNm);
  const fibonacciThetaRad = ((2 * Math.PI * base.prime) / PHI) % (Math.PI * 2);
  const formants = PHONEME_FORMANTS[base.phoneme] ?? {
    f1Hz: 450,
    f2Hz: 1500,
    f3Hz: 2500,
    jawOpen: 0.14,
    lipRound: 0.2,
    browLift: 0.015,
  };
  const atlasMaterialId = ATLAS_MATERIAL_CYCLE[(base.index - 1) % ATLAS_MATERIAL_CYCLE.length];

  return {
    ...base,
    frequencyHz,
    frequency432Hz,
    wavelengthNm,
    cauchyRefractionIndex,
    fibonacciThetaRad,
    formants,
    atlasMaterialId,
    colorHex: color.colorHex,
    hueDeg: color.hueDeg,
    rgb: color.rgb,
  };
});

export const RUNES = PRIMITIVE_TOKENS;

export const TOKEN_BY_GLYPH = new Map<string, PrimitiveToken>(
  PRIMITIVE_TOKENS.map((r) => [r.glyph, r]),
);

export const TOKEN_BY_PRIME = new Map<number, PrimitiveToken>(
  PRIMITIVE_TOKENS.map((r) => [r.prime, r]),
);

export const RUNE_BY_GLYPH = TOKEN_BY_GLYPH;
export const RUNE_BY_PRIME = TOKEN_BY_PRIME;

export const OPERATOR_SET = new Set<string>(HELIX_OPERATORS.map((o) => o.symbol));
