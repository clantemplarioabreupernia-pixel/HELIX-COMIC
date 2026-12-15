// src/data/teaserOrigin00.ts
// Teaser Oficial de Origen: "EL ENCENDIDO" (45 segundos)

export interface TeaserOriginBeat {
  beatId: string;
  startSec: number;
  endSec: number;
  cameraShot: 'wide_staging' | 'close_up_isochoric' | 'low_angle_hero' | 'concert_dynamic';
  speakerId: string;
  secondaryCastIds: Array<string>;
  kinematicLawFocus: string;
  actionCue: string;
  narrationOrLyric: string;
  musicTension: number;
  carrierPrimeHz: number;
}

export const TEASER_ORIGIN_00 = {
  code: 'GALDR-TEASER-00',
  title: 'El Encendido: La Senal que Despierta el Hielo',
  totalDurationSec: 45,
  beats: Array.of<TeaserOriginBeat>(
    {
      beatId: 'ORIG_01_HALLAZGO',
      startSec: 0,
      endSec: 12,
      cameraShot: 'wide_staging',
      speakerId: 'snorri',
      secondaryCastIds: Array.of('freja', 'bjorn', 'fafnir'),
      kinematicLawFocus: 'Refraccion de Cauchy en Hielo + Pulso Base 137 Hz',
      actionCue: 'El Arquitecto ilumina el bloque glaciar donde yace el elenco dormido.',
      narrationOrLyric: 'Durante siglos, el hielo guardo la voz de los antiguos.',
      musicTension: 0.25,
      carrierPrimeHz: 137.0,
    },
    {
      beatId: 'ORIG_02_CONSOLA',
      startSec: 12,
      endSec: 24,
      cameraShot: 'low_angle_hero',
      speakerId: 'sindre',
      secondaryCastIds: Array.of(),
      kinematicLawFocus: 'Interpolacion Quintica C2 + Osciloscopio Runico P33',
      actionCue: 'Encendido de valvulas analógicas anos 70 y emision de la runa cantada.',
      narrationOrLyric: 'Una vieja estacion. Un codigo de 33 primos. Sin escalas prestadas.',
      musicTension: 0.55,
      carrierPrimeHz: 159.0,
    },
    {
      beatId: 'ORIG_03_DESPERTAR',
      startSec: 24,
      endSec: 36,
      cameraShot: 'close_up_isochoric',
      speakerId: 'snorri',
      secondaryCastIds: Array.of('fafnir', 'freja'),
      kinematicLawFocus: 'Retroceso Cubico + Deformacion Isocorica + Kelvin-Voigt',
      actionCue: 'sacudir_escarcha',
      narrationOrLyric: 'El hielo cede cuando la memoria canta.',
      musicTension: 0.80,
      carrierPrimeHz: 143.0,
    },
    {
      beatId: 'ORIG_04_ESTALLIDO_ROCK',
      startSec: 36,
      endSec: 45,
      cameraShot: 'concert_dynamic',
      speakerId: 'skalds',
      secondaryCastIds: Array.of('snorri', 'fafnir', 'bjorn', 'freja', 'sindre'),
      kinematicLawFocus: 'Acoplamiento Viscoelastico Total + Rock Nordico P33',
      actionCue: 'ostinato_guitarra_p33',
      narrationOrLyric: 'GALDR TV — Estudio Cinematografico y Galdr Records.',
      musicTension: 1.0,
      carrierPrimeHz: 137.0,
    },
  ),
};
