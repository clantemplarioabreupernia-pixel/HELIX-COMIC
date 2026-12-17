import yggdrasilAuroraImg from '../assets/images/yggdrasil_crystal_aurora_1797282086701.jpg';
import runesObservatorioImg from '../assets/images/runes_hall_chronicle_1797282088037.jpg';
import forjaSindriImg from '../assets/images/sindri_forge_gold_1797282088065.jpg';
import estudioGaldrTvImg from '../assets/images/galdr_tv_studio_1797282087948.jpg';
import { GaldrSceneKey, StorybookAssetEntry } from '../engine/types';

export const STORYBOOK_ASSETS: Record<GaldrSceneKey, StorybookAssetEntry> = {
  yggdrasil_aurora: {
    key: 'yggdrasil_aurora',
    title: 'Despertar de Yggdrasil',
    imageUrl: yggdrasilAuroraImg,
    palettePrimary: '#38bdf8',
    paletteAccent: '#34d399',
  },
  runas_observatorio: {
    key: 'runas_observatorio',
    title: 'Observatorio de las 33 Runas',
    imageUrl: runesObservatorioImg,
    palettePrimary: '#0ea5e9',
    paletteAccent: '#f59e0b',
  },
  forja_sindri: {
    key: 'forja_sindri',
    title: 'La Forja de Sindri',
    imageUrl: forjaSindriImg,
    palettePrimary: '#f59e0b',
    paletteAccent: '#fb923c',
  },
  estudio_galdr_tv: {
    key: 'estudio_galdr_tv',
    title: 'Estudio Central GALDR TV',
    imageUrl: estudioGaldrTvImg,
    palettePrimary: '#38bdf8',
    paletteAccent: '#fbbf24',
  },
};

let sharedAudioCtx: AudioContext | null = null;

/**
 * Emite un timbre armónico breve cuando cambia el cue activo (Ley de Vibración HELIX).
 */
export function playCueHarmonicChime(frequencyHz: number): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(110, Math.min(1200, frequencyHz)), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  } catch {
    // Silencio seguro antes de interacción del usuario
  }
}

export function resolveSceneForRecipeBeat(
  recipeId: string,
  universo: string,
  beatLabel: string,
  act: 1 | 2 | 3,
): StorybookAssetEntry {
  const lower = `${recipeId} ${beatLabel}`.toLowerCase();
  if (
    lower.includes('sindri') ||
    lower.includes('forja') ||
    lower.includes('yunque') ||
    lower.includes('oro') ||
    lower.includes('ragnar') ||
    lower.includes('fuego')
  ) {
    return STORYBOOK_ASSETS.forja_sindri;
  }
  if (
    lower.includes('noticiero') ||
    lower.includes('galdr tv') ||
    lower.includes('variedades') ||
    lower.includes('bilingüe') ||
    lower.includes('teatro') ||
    lower.includes('estudio') ||
    universo === 'noticiero-austro' ||
    universo === 'buenos-dias-austro' ||
    universo === 'prime-time-teatro'
  ) {
    return act === 2 && lower.includes('runa')
      ? STORYBOOK_ASSETS.runas_observatorio
      : STORYBOOK_ASSETS.estudio_galdr_tv;
  }
  if (
    lower.includes('cauchy') ||
    lower.includes('runa') ||
    lower.includes('mímir') ||
    lower.includes('mimir') ||
    lower.includes('monolito') ||
    lower.includes('espectro') ||
    lower.includes('helix') ||
    universo === 'ciencia-ficcion-futuro' ||
    universo === 'documental-dimensional' ||
    universo === 'historia-austro'
  ) {
    return act === 3 ? STORYBOOK_ASSETS.estudio_galdr_tv : STORYBOOK_ASSETS.runas_observatorio;
  }
  return STORYBOOK_ASSETS.yggdrasil_aurora;
}
