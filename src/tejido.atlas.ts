// src/tejido.atlas.ts
// Adaptador entre TejidoVivo / Beats de GALDR TV y el Atlas de Materia (15 materiales HELIX)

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

export const MAPA_BEATS_GALDR: Array<{
  matchText: string;
  principalId: string;
  secundariosIds: string[];
}> = [
  { matchText: 'yggdrasil', principalId: 'tronco_yggdrasil', secundariosIds: ['hojas_yggdrasil', 'aurora_boreal'] },
  { matchText: 'aurora', principalId: 'aurora_boreal', secundariosIds: ['luz_bifrost', 'cuarzo_glaciar'] },
  { matchText: 'runa', principalId: 'roble_observatorio', secundariosIds: ['ojo_mimir_ambar', 'tunica_volva'] },
  { matchText: 'sindri', principalId: 'oro_forja_sindri', secundariosIds: ['brasas_valhalla', 'basalto_fiordo'] },
  { matchText: 'forja', principalId: 'oro_forja_sindri', secundariosIds: ['brasas_valhalla', 'cuarzo_glaciar'] },
  { matchText: 'mímir', principalId: 'ojo_mimir_ambar', secundariosIds: ['aurora_boreal', 'tunica_volva'] },
  { matchText: 'ragnar', principalId: 'brasas_valhalla', secundariosIds: ['piel_fenrir_gris', 'luz_bifrost'] },
  { matchText: 'noticiero', principalId: 'biopiel_humana', secundariosIds: ['luz_bifrost', 'manto_runico_lana'] },
  { matchText: 'cauchy', principalId: 'cuarzo_glaciar', secundariosIds: ['luz_bifrost', 'aurora_boreal'] },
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
  for (const regla of MAPA_BEATS_GALDR) {
    if (lower.includes(regla.matchText)) {
      const principal = obtenerMaterial(regla.principalId) ?? ATLAS_MATERIA.manto_runico_lana;
      const secundarios = regla.secundariosIds
        .map((id) => obtenerMaterial(id))
        .filter((m): m is MaterialAtlas => m !== null);
      return { principal, secundarios };
    }
  }

  const all = Object.values(ATLAS_MATERIA);
  if (beat.tension >= 0.75) {
    return {
      principal: ATLAS_MATERIA.ojo_mimir_ambar,
      secundarios: [ATLAS_MATERIA.luz_bifrost, ATLAS_MATERIA.manto_runico_lana],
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
