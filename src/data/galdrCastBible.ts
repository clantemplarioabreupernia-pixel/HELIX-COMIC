export interface BiopixelRheologyProfile {
  stiffnessK: number; dampingC: number;
  isochoricDeformationGain: number; articulationVelocityGain: number;
  cauchyDispersion: Array<number>;
}
export interface GaldrCastMember {
  id: string; stageName: string; role: string;
  archetype: 'anchor' | 'commentator' | 'slapstick' | 'mystic' | 'inventor' | 'band';
  primeSeed: number; baseFreqHz: number; timbreHarmonics: Array<number>;
  visualMaterial: string; lutPresetId: string;
  rheology: BiopixelRheologyProfile; signatureActions: Array<string>;
}
export const GALDR_CAST_BIBLE: Record<string, GaldrCastMember> = {
  snorri: {
    id: 'snorri', stageName: 'Snorri "El Ancla"', role: 'Presentador del Thing y Actor Dramatico',
    archetype: 'anchor', primeSeed: 13, baseFreqHz: 143.0, timbreHarmonics: Array.of(1, 2, 3, 5, 7, 11, 13),
    visualMaterial: 'epidermis_porosa_fieltro_y_malla_metalica', lutPresetId: 'orygen_cyan_gold',
    rheology: { stiffnessK: 0.78, dampingC: 0.35, isochoricDeformationGain: 0.22, articulationVelocityGain: 0.92, cauchyDispersion: Array.of(700.0, 546.1, 435.8) },
    signatureActions: Array.of('sacudir_escarcha', 'mirada_camara_indignada', 'ajuste_corbata_runica'),
  },
  fafnir: {
    id: 'fafnir', stageName: 'Fafnir Jr.', role: 'Comentarista Critico y Analista de Conducta',
    archetype: 'commentator', primeSeed: 37, baseFreqHz: 74.0, timbreHarmonics: Array.of(1, 2, 3, 4, 7, 11, 19),
    visualMaterial: 'escamas_iridiscentes_cauchy_y_terciopelo', lutPresetId: 'orygen_ember_slate',
    rheology: { stiffnessK: 0.62, dampingC: 0.42, isochoricDeformationGain: 0.30, articulationVelocityGain: 0.85, cauchyDispersion: Array.of(705.0, 540.0, 420.0) },
    signatureActions: Array.of('sorbo_taza_humeante', 'risa_sarcastica_humo', 'ajuste_audifonos_estudio'),
  },
  bjorn: {
    id: 'bjorn', stageName: 'Bjorn el Perezoso', role: 'Cinematica Fisica Exagerada e Inercia de Alta Masa',
    archetype: 'slapstick', primeSeed: 7, baseFreqHz: 91.0, timbreHarmonics: Array.of(1, 2, 3, 5, 7),
    visualMaterial: 'lana_tejida_epidermis_elastica_y_cuero', lutPresetId: 'orygen_nordic_frost',
    rheology: { stiffnessK: 0.34, dampingC: 0.24, isochoricDeformationGain: 0.48, articulationVelocityGain: 0.68, cauchyDispersion: Array.of(695.0, 550.0, 440.0) },
    signatureActions: Array.of('reposo_sobre_camara', 'oscilacion_abdominal_elastica', 'caida_inercial'),
  },
  freja: {
    id: 'freja', stageName: 'Freja-Volva', role: 'Estratega de Leyes Antiguas (Gragas / Danelaw)',
    archetype: 'mystic', primeSeed: 73, baseFreqHz: 219.0, timbreHarmonics: Array.of(1, 3, 5, 7, 11, 13, 17),
    visualMaterial: 'lino_bordado_runas_luminosas_y_ambar', lutPresetId: 'orygen_aurora_teal',
    rheology: { stiffnessK: 0.84, dampingC: 0.55, isochoricDeformationGain: 0.14, articulationVelocityGain: 0.76, cauchyDispersion: Array.of(680.0, 535.0, 415.0) },
    signatureActions: Array.of('trazar_runa_aire', 'golpe_baston_suelo', 'elevacion_ceja_analitica'),
  },
  sindre: {
    id: 'sindre', stageName: 'Sindre el Inventor', role: 'Alquimista de Biopixeles y Luthier Acustico P33',
    archetype: 'inventor', primeSeed: 53, baseFreqHz: 159.0, timbreHarmonics: Array.of(1, 2, 3, 5, 11, 13),
    visualMaterial: 'laton_pulido_cuero_curtido_y_cristal_optico', lutPresetId: 'orygen_cyan_gold',
    rheology: { stiffnessK: 0.70, dampingC: 0.30, isochoricDeformationGain: 0.28, articulationVelocityGain: 0.95, cauchyDispersion: Array.of(710.0, 546.1, 430.0) },
    signatureActions: Array.of('arco_voltaico_foco', 'ajuste_lentes_prismaticos'),
  },
  skalds: {
    id: 'skalds', stageName: 'Los Skalds del Caos', role: 'Ensamble de Rock Nordico No Pitagorico P33 + Coro',
    archetype: 'band', primeSeed: 137, baseFreqHz: 137.0, timbreHarmonics: Array.of(1, 2, 3, 5, 7, 11, 13, 17, 19),
    visualMaterial: 'madera_tallada_cuerdas_resonantes_y_pieles', lutPresetId: 'orygen_ember_slate',
    rheology: { stiffnessK: 0.50, dampingC: 0.20, isochoricDeformationGain: 0.42, articulationVelocityGain: 0.98, cauchyDispersion: Array.of(700.0, 546.1, 435.8) },
    signatureActions: Array.of('ostinato_guitarra_p33', 'percusion_polirritmica', 'solo_tagelharpa'),
  },
};
