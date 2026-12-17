import { ComicRecipeConfig } from './types';

export const COMIC_RECIPES: ComicRecipeConfig[] = [
  {
    id: 'galdr-yggdrasil-01',
    slug: 'galdr-yggdrasil-01',
    title: 'GALDR TV — El Despertar de Yggdrasil',
    subtitle: 'Edición determinista HELIX-V2 · 400 cuadros certificados en P₃₃',
    author: 'Javier Alberto Abreu Molina',
    fps: 60,
    width: 1280,
    height: 720,
    duracionSeg: 300,
    framesTotales: 400,
    selloResonancia: '56073372',
    qomegaScript: `# GALDR TV / HELIX - GUION DECLARATIVO .QOMEGA
TITULO "GALDR TV — El Despertar de Yggdrasil"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 60
DURACION 300 400
SELLO 56073372
ARMONIA 432 0.82

CUE ACTO_1 0 75 yggdrasil_aurora "Bragi Skáld" "Bajo la aurora boreal, las raíces de cuarzo de Yggdrasil despiertan en aritmética P₃₃." -14 0.62 432 8
CUE ACTO_2 75 150 runas_observatorio "Völva Eira" "Treinta y tres runas grabadas en basalto sostienen la refracción de Cauchy y la memoria Pauli-SoA." 16 -0.45 486 10
CUE ACTO_3 150 225 forja_sindri "Sindri Brokkr" "En la fragua de oro líquido, la voz humana articula formantes F₁, F₂ y F₃ sin alucinaciones." -8 0.35 528 12
CUE ACTO_4 225 300 estudio_galdr_tv "Freya Lindqvist" "Emisión continua 24/7 de GALDR TV: donde lenguaje HELIX y escena coinciden bit a bit." 0 0.78 648 16`,
  },
  {
    id: 'observatorio-leyes',
    slug: 'observatorio-ocho-leyes',
    title: 'Crónicas de las 33 Runas y 8 Leyes Herméticas',
    subtitle: 'Tratado visual de correspondencia espacial y prueba SMT SAT',
    author: 'Javier Alberto Abreu Molina',
    fps: 30,
    width: 1280,
    height: 720,
    duracionSeg: 120,
    framesTotales: 240,
    selloResonancia: '88412033',
    qomegaScript: `# GALDR TV / HELIX - OBSERVATORIO RÚNICO
TITULO "Crónicas de las 33 Runas y 8 Leyes Herméticas"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 30
DURACION 120 240
SELLO 88412033
ARMONIA 528 0.88

CUE LEY_1_2 0 40 runas_observatorio "Völva Eira" "Como es arriba en el grafo SMT, así es abajo en cada biopíxel del escenario 3D." -18 0.72 528 8
CUE LEY_3_4 40 80 forja_sindri "Sindri Brokkr" "Luz áurea y sombra glaciar oscilan a 528 Hz manteniendo el equilibrio Q16.16." 14 -0.32 594 12
CUE LEY_5_8 80 120 estudio_galdr_tv "Freya Lindqvist" "Ocho principios herméticos sellados en una raíz Merkle verificable en milisegundos." 0 0.84 660 16`,
  },
  {
    id: 'teatro-anillo-p33',
    slug: 'teatro-anillo-p33',
    title: 'La Forja de Sindri y Cómic 3D GALDR (Anillo P₃₃)',
    subtitle: 'Integración de lenguaje simbólico HELIX y emisión Origen Film',
    author: 'Javier Alberto Abreu Molina',
    fps: 60,
    width: 1280,
    height: 720,
    duracionSeg: 180,
    framesTotales: 360,
    selloResonancia: '33137560',
    qomegaScript: `# GALDR TV / HELIX - FORJA DE SINDRI Y CÓMIC 3D
TITULO "La Forja de Sindri y Cómic 3D GALDR"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 60
DURACION 180 360
SELLO 33137560
ARMONIA 457 0.76

CUE APERTURA 0 60 forja_sindri "Sindri Brokkr" "El yunque prismático resuena: 33 tokens gobiernan cámara, materia y sonido." -10 0.65 457 12
CUE SENDERO 60 120 yggdrasil_aurora "Bragi Skáld" "Cada paso bajo el fresno Yggdrasil queda sellado en el ledger determinista." 12 0.48 512 8
CUE CLAUSURA 120 180 estudio_galdr_tv "Oráculo P₃₃" "Raíz verificada: cero deriva entre máquina local y emisión GALDR TV." 0 0.85 685 16`,
  },
];
