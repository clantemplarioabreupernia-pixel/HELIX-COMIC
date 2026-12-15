// src/data/pilotEpisode01.ts
// Episodio Piloto #01: "LA FRECUENCIA DEL HIELO" (150 segundos / 2m 30s)

export interface PilotSceneBeat {
  beatId: string;
  act: 1 | 2 | 3;
  startSec: number;
  endSec: number;
  cameraShot: 'wide_staging' | 'close_up_squash' | 'medium_split' | 'low_angle_hero' | 'concert_dynamic';
  speakerId: string;
  secondaryCastIds: string[];
  disneyPrincipleFocus: string;
  actionCue: string;
  dialogue: string;
  musicTension: number; // 0.0 a 1.0 (dispara Rock Nordico P33)
  carrierPrimeHz: number;
}

export const PILOT_EPISODE_01: {
  episodeCode: string;
  title: string;
  totalDurationSec: number;
  beats: PilotSceneBeat[];
} = {
  episodeCode: 'GALDR-EP01',
  title: 'La Frecuencia del Hielo',
  totalDurationSec: 150,
  beats: [
    {
      beatId: 'ACT1_BEAT1',
      act: 1,
      startSec: 0,
      endSec: 18,
      cameraShot: 'wide_staging',
      speakerId: 'snorri',
      secondaryCastIds: [],
      disneyPrincipleFocus: 'Staging + Slow In/Out',
      actionCue: 'Bloque de hielo glaciar en cabina TV anos 70 vibra a 137 Hz hasta resquebrajarse.',
      dialogue: '',
      musicTension: 0.25,
      carrierPrimeHz: 137.0,
    },
    {
      beatId: 'ACT1_BEAT2',
      act: 1,
      startSec: 18,
      endSec: 45,
      cameraShot: 'close_up_squash',
      speakerId: 'snorri',
      secondaryCastIds: [],
      disneyPrincipleFocus: 'Anticipation + Squash & Stretch + Follow Through',
      actionCue: 'sacudir_escarcha',
      dialogue: 'Que ano es este? Estabamos votando la ley de tierras en el Thing de Islandia... y quien puso esta caja luminosa frente a mi cara?',
      musicTension: 0.35,
      carrierPrimeHz: 143.0,
    },
    {
      beatId: 'ACT2_BEAT1',
      act: 2,
      startSec: 45,
      endSec: 75,
      cameraShot: 'medium_split',
      speakerId: 'snorri',
      secondaryCastIds: ['fafnir'],
      disneyPrincipleFocus: 'Solid Drawing + Timing',
      actionCue: 'ajuste_corbata_runica',
      dialogue: 'Buenas noches, Europa. Hoy analizamos la crisis moderna de la atencion humana bajo las leyes Gragas del siglo diez: antes quien rompia su palabra perdia su lugar en la asamblea; hoy lo llaman tendencia.',
      musicTension: 0.45,
      carrierPrimeHz: 143.0,
    },
    {
      beatId: 'ACT2_BEAT2',
      act: 2,
      startSec: 75,
      endSec: 105,
      cameraShot: 'medium_split',
      speakerId: 'fafnir',
      secondaryCastIds: ['snorri', 'bjorn', 'sindre'],
      disneyPrincipleFocus: 'Exaggeration + Secondary Action',
      actionCue: 'risa_sarcastica_humo',
      dialogue: 'No es falta de leyes, Snorri, es miedo al silencio. En mi cueva yo acumulaba oro; los humanos de este siglo acumulan pantallas para no enfrentarse a su propia sombra.',
      musicTension: 0.60,
      carrierPrimeHz: 74.0,
    },
    {
      beatId: 'ACT3_BEAT1',
      act: 3,
      startSec: 105,
      endSec: 125,
      cameraShot: 'low_angle_hero',
      speakerId: 'freja',
      secondaryCastIds: ['snorri', 'fafnir'],
      disneyPrincipleFocus: 'Arcs (SLERP) + Anticipation',
      actionCue: 'trazar_runa_aire',
      dialogue: 'El hielo solo cede cuando la memoria canta. Que suene el hierro sin cadenas!',
      musicTension: 0.85,
      carrierPrimeHz: 219.0,
    },
    {
      beatId: 'ACT3_BEAT2',
      act: 3,
      startSec: 125,
      endSec: 150,
      cameraShot: 'concert_dynamic',
      speakerId: 'skalds',
      secondaryCastIds: ['snorri', 'fafnir', 'bjorn', 'freja', 'sindre'],
      disneyPrincipleFocus: 'Follow Through + Overlapping Action (12 Principios)',
      actionCue: 'riff_guitarra_p33',
      dialogue: '[CIERRE MUSICAL: Rock Nordico Cero Pitagoras P33 + Tagelharpa + Logotipo GALDR TV]',
      musicTension: 1.0,
      carrierPrimeHz: 137.0,
    },
  ],
};
