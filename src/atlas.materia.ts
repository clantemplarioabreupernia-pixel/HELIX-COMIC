// src/atlas.materia.ts
// Atlas de Materia GALDR & HELIX — 15 materiales físicos viscoelásticos y ópticos (P_33 + Cauchy)

export type Textura =
  | 'lana' | 'pelo' | 'madera' | 'piel' | 'tierra'
  | 'cielo' | 'tela' | 'vidrio' | 'hoja' | 'mimbre';

export interface MaterialAtlas {
  id: string;
  nombre: string;
  claveMental: string;

  cohesion: number;
  volumen: number;
  amortiguamiento: number;
  frecuenciaRespiracion: number;
  rigidez: number;

  colorBase: [number, number, number];
  colorSecundario: [number, number, number];
  textura: Textura;
  refraccion: number;

  respuestaViento: number;
  respuestaClimax: number;
  respuestaReposo: number;

  restricciones: {
    cohesionMin: number;
    cohesionMax: number;
    volumenMin: number;
    volumenMax: number;
    respiracionMin: number;
    respiracionMax: number;
  };
}

const CARMESI_RUNA: [number, number, number] = [0.72, 0.16, 0.14];
const AURORA_CIELO: [number, number, number] = [0.42, 0.78, 0.90];
const PIEL_VIVA:    [number, number, number] = [0.92, 0.78, 0.68];
const ROBLE_OSC:    [number, number, number] = [0.35, 0.22, 0.14];
const BASALTO_GRIS: [number, number, number] = [0.36, 0.39, 0.45];
const CUARZO_PURO:  [number, number, number] = [0.94, 0.96, 0.98];
const ORO_SINDRI:   [number, number, number] = [0.92, 0.68, 0.18];
const VERDE_FRESNO: [number, number, number] = [0.22, 0.52, 0.38];
const TIERRA_FIORD: [number, number, number] = [0.26, 0.20, 0.15];

export const ATLAS_MATERIA: Record<string, MaterialAtlas> = {
  manto_runico_lana: {
    id: 'manto_runico_lana',
    nombre: 'Manto Rúnico de Lana Tejida',
    claveMental: 'Manto del Skáld bajo la aurora',
    cohesion: 0.70, volumen: 0.55, amortiguamiento: 0.88,
    frecuenciaRespiracion: 0.35, rigidez: 0.40,
    colorBase: CARMESI_RUNA, colorSecundario: [0.55, 0.10, 0.12],
    textura: 'lana', refraccion: 0.15,
    respuestaViento: 0.65, respuestaClimax: 0.55, respuestaReposo: 0.30,
    restricciones: {
      cohesionMin: 0.50, cohesionMax: 0.85,
      volumenMin: 0.35, volumenMax: 0.75,
      respiracionMin: 0.20, respiracionMax: 0.55,
    },
  },
  biopiel_humana: {
    id: 'biopiel_humana', nombre: 'Biopiel Subsuperficial SSS', claveMental: 'Rostro vivo del presentador HELIX',
    cohesion: 0.85, volumen: 0.40, amortiguamiento: 0.92,
    frecuenciaRespiracion: 0.55, rigidez: 0.70,
    colorBase: PIEL_VIVA, colorSecundario: [0.85, 0.65, 0.55],
    textura: 'piel', refraccion: 0.25,
    respuestaViento: 0.10, respuestaClimax: 0.30, respuestaReposo: 0.15,
    restricciones: {
      cohesionMin: 0.75, cohesionMax: 0.95,
      volumenMin: 0.30, volumenMax: 0.55,
      respiracionMin: 0.40, respiracionMax: 0.70,
    },
  },
  cabello_anisotropico: {
    id: 'cabello_anisotropico', nombre: 'Cabello Anisotrópico Nórdico', claveMental: 'Hebras dinámicas en el viento del fiordo',
    cohesion: 0.45, volumen: 0.50, amortiguamiento: 0.90,
    frecuenciaRespiracion: 0.30, rigidez: 0.20,
    colorBase: ROBLE_OSC, colorSecundario: [0.45, 0.30, 0.20],
    textura: 'pelo', refraccion: 0.30,
    respuestaViento: 0.80, respuestaClimax: 0.60, respuestaReposo: 0.20,
    restricciones: {
      cohesionMin: 0.30, cohesionMax: 0.60,
      volumenMin: 0.35, volumenMax: 0.65,
      respiracionMin: 0.15, respiracionMax: 0.45,
    },
  },
  piel_fenrir_gris: {
    id: 'piel_fenrir_gris', nombre: 'Crin de Basalto y Niebla', claveMental: 'Sombra ártica de Fenrir',
    cohesion: 0.30, volumen: 0.70, amortiguamiento: 0.85,
    frecuenciaRespiracion: 0.75, rigidez: 0.15,
    colorBase: BASALTO_GRIS, colorSecundario: [0.22, 0.25, 0.32],
    textura: 'pelo', refraccion: 0.20,
    respuestaViento: 0.90, respuestaClimax: 0.95, respuestaReposo: 0.10,
    restricciones: {
      cohesionMin: 0.15, cohesionMax: 0.45,
      volumenMin: 0.50, volumenMax: 0.90,
      respiracionMin: 0.55, respiracionMax: 0.95,
    },
  },
  ojo_mimir_ambar: {
    id: 'ojo_mimir_ambar', nombre: 'Ojo de Mímir (Cristal Ámbar)', claveMental: 'Córnea húmeda que refleja las 33 runas',
    cohesion: 0.95, volumen: 0.20, amortiguamiento: 0.95,
    frecuenciaRespiracion: 1.20, rigidez: 0.90,
    colorBase: ORO_SINDRI, colorSecundario: [0.60, 0.25, 0.08],
    textura: 'vidrio', refraccion: 0.85,
    respuestaViento: 0.00, respuestaClimax: 0.40, respuestaReposo: 0.05,
    restricciones: {
      cohesionMin: 0.90, cohesionMax: 1.00,
      volumenMin: 0.10, volumenMax: 0.30,
      respiracionMin: 1.00, respiracionMax: 1.50,
    },
  },
  cuarzo_glaciar: {
    id: 'cuarzo_glaciar', nombre: 'Cuarzo Glaciar de Cauchy', claveMental: 'Arista prismática de Niflheim',
    cohesion: 0.98, volumen: 0.15, amortiguamiento: 0.98,
    frecuenciaRespiracion: 0.10, rigidez: 0.98,
    colorBase: CUARZO_PURO, colorSecundario: [0.78, 0.88, 0.96],
    textura: 'vidrio', refraccion: 0.60,
    respuestaViento: 0.00, respuestaClimax: 0.10, respuestaReposo: 0.00,
    restricciones: {
      cohesionMin: 0.95, cohesionMax: 1.00,
      volumenMin: 0.10, volumenMax: 0.20,
      respiracionMin: 0.00, respiracionMax: 0.20,
    },
  },
  tunica_volva: {
    id: 'tunica_volva', nombre: 'Túnica de la Völva', claveMental: 'Tela ceremonial del oráculo nórdico',
    cohesion: 0.60, volumen: 0.45, amortiguamiento: 0.90,
    frecuenciaRespiracion: 0.25, rigidez: 0.35,
    colorBase: [0.42, 0.48, 0.68], colorSecundario: [0.28, 0.34, 0.52],
    textura: 'tela', refraccion: 0.10,
    respuestaViento: 0.20, respuestaClimax: 0.30, respuestaReposo: 0.40,
    restricciones: {
      cohesionMin: 0.45, cohesionMax: 0.75,
      volumenMin: 0.30, volumenMax: 0.60,
      respiracionMin: 0.10, respiracionMax: 0.40,
    },
  },
  roble_observatorio: {
    id: 'roble_observatorio', nombre: 'Roble del Salón Rúnico', claveMental: 'Viga tallada con Elder Futhark',
    cohesion: 0.90, volumen: 0.35, amortiguamiento: 0.94,
    frecuenciaRespiracion: 0.05, rigidez: 0.85,
    colorBase: ROBLE_OSC, colorSecundario: [0.20, 0.12, 0.06],
    textura: 'madera', refraccion: 0.05,
    respuestaViento: 0.05, respuestaClimax: 0.15, respuestaReposo: 0.05,
    restricciones: {
      cohesionMin: 0.80, cohesionMax: 0.98,
      volumenMin: 0.25, volumenMax: 0.45,
      respiracionMin: 0.00, respiracionMax: 0.15,
    },
  },
  basalto_fiordo: {
    id: 'basalto_fiordo', nombre: 'Basalto Volcánico del Fiordo', claveMental: 'Suelo mineral de Midgard',
    cohesion: 0.40, volumen: 0.60, amortiguamiento: 0.92,
    frecuenciaRespiracion: 0.02, rigidez: 0.30,
    colorBase: TIERRA_FIORD, colorSecundario: [0.16, 0.13, 0.10],
    textura: 'tierra', refraccion: 0.02,
    respuestaViento: 0.00, respuestaClimax: 0.05, respuestaReposo: 0.02,
    restricciones: {
      cohesionMin: 0.25, cohesionMax: 0.55,
      volumenMin: 0.45, volumenMax: 0.75,
      respiracionMin: 0.00, respiracionMax: 0.10,
    },
  },
  hojas_yggdrasil: {
    id: 'hojas_yggdrasil', nombre: 'Follaje Cristalino de Yggdrasil', claveMental: 'Hojas bioluminiscentes del Fresno Cósmico',
    cohesion: 0.35, volumen: 0.55, amortiguamiento: 0.88,
    frecuenciaRespiracion: 0.45, rigidez: 0.10,
    colorBase: VERDE_FRESNO, colorSecundario: [0.15, 0.42, 0.32],
    textura: 'hoja', refraccion: 0.20,
    respuestaViento: 0.95, respuestaClimax: 0.85, respuestaReposo: 0.15,
    restricciones: {
      cohesionMin: 0.20, cohesionMax: 0.50,
      volumenMin: 0.40, volumenMax: 0.70,
      respiracionMin: 0.30, respiracionMax: 0.60,
    },
  },
  tronco_yggdrasil: {
    id: 'tronco_yggdrasil', nombre: 'Corteza de Basalto de Yggdrasil', claveMental: 'Eje inmóvil de los Nueve Reinos',
    cohesion: 0.95, volumen: 0.30, amortiguamiento: 0.96,
    frecuenciaRespiracion: 0.03, rigidez: 0.95,
    colorBase: [0.22, 0.18, 0.16], colorSecundario: [0.14, 0.11, 0.10],
    textura: 'madera', refraccion: 0.03,
    respuestaViento: 0.02, respuestaClimax: 0.08, respuestaReposo: 0.01,
    restricciones: {
      cohesionMin: 0.90, cohesionMax: 1.00,
      volumenMin: 0.20, volumenMax: 0.40,
      respiracionMin: 0.00, respiracionMax: 0.08,
    },
  },
  aurora_boreal: {
    id: 'aurora_boreal', nombre: 'Aurora Boreal Naviers-Stokes', claveMental: 'Bóveda espectral de Asgard',
    cohesion: 0.05, volumen: 0.85, amortiguamiento: 0.99,
    frecuenciaRespiracion: 0.08, rigidez: 0.00,
    colorBase: AURORA_CIELO, colorSecundario: [0.68, 0.90, 0.96],
    textura: 'cielo', refraccion: 0.95,
    respuestaViento: 0.40, respuestaClimax: 0.20, respuestaReposo: 0.30,
    restricciones: {
      cohesionMin: 0.00, cohesionMax: 0.15,
      volumenMin: 0.75, volumenMax: 0.95,
      respiracionMin: 0.05, respiracionMax: 0.20,
    },
  },
  luz_bifrost: {
    id: 'luz_bifrost', nombre: 'Prisma del Puente Bifröst', claveMental: 'Refracción pura de 380–750 nm',
    cohesion: 0.10, volumen: 0.30, amortiguamiento: 0.97,
    frecuenciaRespiracion: 0.60, rigidez: 0.00,
    colorBase: [0.95, 0.85, 0.55], colorSecundario: [0.35, 0.78, 0.95],
    textura: 'vidrio', refraccion: 0.90,
    respuestaViento: 0.00, respuestaClimax: 0.50, respuestaReposo: 0.40,
    restricciones: {
      cohesionMin: 0.05, cohesionMax: 0.20,
      volumenMin: 0.20, volumenMax: 0.40,
      respiracionMin: 0.45, respiracionMax: 0.75,
    },
  },
  oro_forja_sindri: {
    id: 'oro_forja_sindri', nombre: 'Oro Fundido de Sindri', claveMental: 'Crisol de la forja enana',
    cohesion: 0.75, volumen: 0.40, amortiguamiento: 0.93,
    frecuenciaRespiracion: 0.15, rigidez: 0.65,
    colorBase: ORO_SINDRI, colorSecundario: [0.65, 0.35, 0.10],
    textura: 'mimbre', refraccion: 0.08,
    respuestaViento: 0.10, respuestaClimax: 0.15, respuestaReposo: 0.20,
    restricciones: {
      cohesionMin: 0.60, cohesionMax: 0.85,
      volumenMin: 0.30, volumenMax: 0.50,
      respiracionMin: 0.05, respiracionMax: 0.25,
    },
  },
  brasas_valhalla: {
    id: 'brasas_valhalla', nombre: 'Brasas y Flora de Valhalla', claveMental: 'Chispas ascendentes de la fragua',
    cohesion: 0.50, volumen: 0.55, amortiguamiento: 0.89,
    frecuenciaRespiracion: 0.55, rigidez: 0.25,
    colorBase: [0.90, 0.52, 0.22], colorSecundario: [0.70, 0.35, 0.15],
    textura: 'hoja', refraccion: 0.25,
    respuestaViento: 0.85, respuestaClimax: 0.50, respuestaReposo: 0.25,
    restricciones: {
      cohesionMin: 0.35, cohesionMax: 0.65,
      volumenMin: 0.40, volumenMax: 0.70,
      respiracionMin: 0.40, respiracionMax: 0.70,
    },
  },
};

export function obtenerMaterial(id: string): MaterialAtlas | null {
  return ATLAS_MATERIA[id] ?? null;
}

export function listarMateriales(): string[] {
  return Object.keys(ATLAS_MATERIA);
}

export function verificarMaterialEnEstado(
  material: MaterialAtlas,
  estado: 'reposo' | 'transición' | 'clímax',
): string[] {
  const errores: string[] = [];
  const { restricciones } = material;

  if (material.cohesion < restricciones.cohesionMin || material.cohesion > restricciones.cohesionMax) {
    errores.push(`${material.id}: cohesión ${material.cohesion} fuera de [${restricciones.cohesionMin}, ${restricciones.cohesionMax}]`);
  }
  if (material.volumen < restricciones.volumenMin || material.volumen > restricciones.volumenMax) {
    errores.push(`${material.id}: volumen ${material.volumen} fuera de [${restricciones.volumenMin}, ${restricciones.volumenMax}]`);
  }
  if (
    material.frecuenciaRespiracion < restricciones.respiracionMin ||
    material.frecuenciaRespiracion > restricciones.respiracionMax
  ) {
    errores.push(
      `${material.id}: frecuenciaRespiracion ${material.frecuenciaRespiracion} fuera de [${restricciones.respiracionMin}, ${restricciones.respiracionMax}]`,
    );
  }
  if (estado === 'clímax' && material.respuestaClimax < 0) {
    errores.push(`${material.id}: respuestaClimax negativa en clímax`);
  }
  return errores;
}
