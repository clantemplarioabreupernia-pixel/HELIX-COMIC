// src/tejido.atlas.ts
// Adaptador entre TejidoVivo / Beats de Sintergia y el Atlas de Materia (15 materiales)

import { ATLAS_MATERIA, MaterialAtlas, obtenerMaterial } from './atlas.materia';
import { Beat } from './comic.schema';

export type EstadoNarrativo = 'reposo' | 'transición' | 'clímax';

export interface BeatSintergia {
  t: number;
  tension: number;
  act: 1 | 2 | 3;
  label: string;
  estado: EstadoNarrativo;
  materialPrincipal: MaterialAtlas;
  materialesSecundarios: MaterialAtlas[];
  claveMental: string;
}

export const MAPA_BEATS_CAPERUCITA: Array<{
  matchText: string;
  principalId: string;
  secundariosIds: string[];
}> = [
  { matchText: 'madre', principalId: 'capa_roja_lana', secundariosIds: ['cesta_mimbre', 'piel_nina'] },
  { matchText: 'bosque', principalId: 'hojas_arbol', secundariosIds: ['tronco_arbol', 'capa_roja_lana'] },
  { matchText: 'lobo aparece', principalId: 'pelaje_lobo', secundariosIds: ['ojo_lobo', 'tierra_bosque'] },
  { matchText: 'flores', principalId: 'flores_campo', secundariosIds: ['hojas_arbol', 'cielo_diafano'] },
  { matchText: 'casa de la abuela', principalId: 'madera_puerta', secundariosIds: ['vestido_abuela', 'pelaje_lobo'] },
  { matchText: 'puerta', principalId: 'luz_ventana', secundariosIds: ['madera_puerta', 'ojo_lobo'] },
  { matchText: 'ojos', principalId: 'ojo_lobo', secundariosIds: ['dientes_lobo', 'pelaje_lobo'] },
  { matchText: 'cazador', principalId: 'cielo_diafano', secundariosIds: ['capa_roja_lana', 'tronco_arbol'] },
  { matchText: 'promete', principalId: 'cielo_diafano', secundariosIds: ['flores_campo', 'cesta_mimbre'] },
];

export function estadoDesdeTension(tension: number): EstadoNarrativo {
  if (tension >= 0.72) return 'clímax';
  if (tension >= 0.35) return 'transición';
  return 'reposo';
}

export function resolverMaterialParaBeat(beat: Beat, index: number): {
  principal: MaterialAtlas;
  secundarios: MaterialAtlas[];
} {
  const lower = beat.label.toLowerCase();
  for (const regla of MAPA_BEATS_CAPERUCITA) {
    if (lower.includes(regla.matchText)) {
      const principal = obtenerMaterial(regla.principalId) ?? ATLAS_MATERIA.capa_roja_lana;
      const secundarios = regla.secundariosIds
        .map((id) => obtenerMaterial(id))
        .filter((m): m is MaterialAtlas => m !== null);
      return { principal, secundarios };
    }
  }

  const all = Object.values(ATLAS_MATERIA);
  if (beat.tension >= 0.75) {
    return {
      principal: ATLAS_MATERIA.ojo_lobo,
      secundarios: [ATLAS_MATERIA.luz_ventana, ATLAS_MATERIA.capa_roja_lana],
    };
  }
  const principal = all[index % all.length];
  const secA = all[(index + 3) % all.length];
  const secB = all[(index + 7) % all.length];
  return { principal, secundarios: [secA, secB] };
}

export function enriquecerBeatsConAtlas(beats: Beat[]): BeatSintergia[] {
  return beats.map((beat, idx) => {
    const { principal, secundarios } = resolverMaterialParaBeat(beat, idx);
    return {
      t: beat.t,
      tension: beat.tension,
      act: beat.act,
      label: beat.label,
      estado: estadoDesdeTension(beat.tension),
      materialPrincipal: principal,
      materialesSecundarios: secundarios,
      claveMental: principal.claveMental,
    };
  });
}

export function obtenerParametrosFisicosMaterial(
  beat: BeatSintergia,
  tension: number,
  dissipationK: number,
): MaterialAtlas {
  const base = beat.materialPrincipal;
  const amp = 1 + tension * base.respuestaClimax * 0.35;
  const damp = Math.min(0.99, Math.max(0.75, base.amortiguamiento - dissipationK * 0.25));
  return {
    ...base,
    frecuenciaRespiracion: base.frecuenciaRespiracion * amp,
    amortiguamiento: damp,
    refraccion: Math.min(1, base.refraccion + tension * 0.15),
  };
}
