import { ComicRecipeConfig } from './types';

export const COMIC_RECIPES: ComicRecipeConfig[] = [
  {
    id: 'caperucita-cap1',
    slug: 'caperucita-cap1',
    title: 'Caperucita — Capítulo 1: El Bosque de Cristal',
    subtitle: 'Edición determinista Sintergia · 400 cuadros certificados',
    author: 'Javier Alberto Abreu Molina',
    fps: 60,
    width: 1280,
    height: 720,
    duracionSeg: 300,
    framesTotales: 400,
    selloResonancia: '56073372',
    qomegaScript: `# CRISTAL COMICS - GUION DECLARATIVO .QOMEGA
TITULO "Caperucita — Capítulo 1: El Bosque de Cristal"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 60
DURACION 300 400
SELLO 56073372
ARMONIA 432 0.82

# Acto I: Umbral del bosque bioluminiscente (Ley de Mentalismo y Correspondencia)
CUE ACTO_1 0 75 caperucita_bosque "Narrador" "Al caer la tarde, los pinos de cuarzo despertaron bajo el farol ámbar de Caperucita." -14 0.62 432 8

# Acto II: El encuentro ante el monolito prismático (Ley de Polaridad)
CUE ACTO_2 75 150 caperucita_lobo "Lobo de Obsidiana" "No temas al reflejo, viajera: el prisma solo devuelve la geometría de tus pasos." 16 -0.45 486 10

# Acto III: La cámara de las Ocho Leyes (Ley de Vibración y Ritmo)
CUE ACTO_3 150 225 observatorio_leyes "Astrónoma" "Ocho columnas sostienen la bóveda: cada cuadro sella su propio hash en el árbol." -8 0.35 528 12

# Acto IV: Síntesis en el Teatro Dimensional (Ley de Síntesis)
CUE ACTO_4 225 300 teatro_escenario "Coro Sintergia" "Donde forma y relato coinciden, la escena permanece idéntica en cualquier observador." 0 0.78 648 16`,
  },
  {
    id: 'observatorio-leyes',
    slug: 'observatorio-ocho-leyes',
    title: 'El Observatorio de las 8 Leyes Herméticas',
    subtitle: 'Tratado visual de correspondencia espacial y prueba SMT',
    author: 'Javier Alberto Abreu Molina',
    fps: 30,
    width: 1280,
    height: 720,
    duracionSeg: 120,
    framesTotales: 240,
    selloResonancia: '88412033',
    qomegaScript: `# CRISTAL COMICS - OBSERVATORIO HERMETICO
TITULO "El Observatorio de las 8 Leyes Herméticas"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 30
DURACION 120 240
SELLO 88412033
ARMONIA 528 0.88

CUE LEY_1_2 0 40 observatorio_leyes "Völva" "Como es arriba en el grafo SMT, así es abajo en cada píxel del escenario 3D." -18 0.72 528 8
CUE LEY_3_4 40 80 caperucita_lobo "Skáld" "Luz áurea y sombra azulada oscilan a 528 Hz sin perder el equilibrio del plano." 14 -0.32 594 12
CUE LEY_5_8 80 120 teatro_escenario "Galdramaður" "Ocho principios sellados en una raíz Merkle verificable en milisegundos." 0 0.84 660 16`,
  },
  {
    id: 'teatro-anillo-p33',
    slug: 'teatro-anillo-p33',
    title: 'Crónica del Teatro Dimensional P₃₃',
    subtitle: 'Integración de lenguaje simbólico HELIX y Sintergia',
    author: 'Javier Alberto Abreu Molina',
    fps: 60,
    width: 1280,
    height: 720,
    duracionSeg: 180,
    framesTotales: 360,
    selloResonancia: '33137560',
    qomegaScript: `# CRISTAL COMICS - TEATRO DIMENSIONAL P33
TITULO "Crónica del Teatro Dimensional P₃₃"
AUTOR "Javier Alberto Abreu Molina"
LIENZO 1280 720 60
DURACION 180 360
SELLO 33137560
ARMONIA 457 0.76

CUE APERTURA 0 60 teatro_escenario "Maestro de Escena" "El telón prismático se alza: 33 tokens gobiernan cámara, materia y sonido." -10 0.65 457 12
CUE SENDERO 60 120 caperucita_bosque "Caperucita" "Cada paso en el sendero de cuarzo queda registrado en el ledger determinista." 12 0.48 512 8
CUE CLAUSURA 120 180 observatorio_leyes "Oráculo P₃₃" "Raíz verificada: cero deriva entre máquina local y emisión en servidor." 0 0.85 685 16`,
  },
];
