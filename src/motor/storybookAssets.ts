import caperucitaBosqueImg from '../assets/images/caperucita_bosque_cristal_1797215970954.jpg';
import caperucitaLoboImg from '../assets/images/caperucita_lobo_prisma_1797215972120.jpg';
import observatorioLeyesImg from '../assets/images/observatorio_ocho_leyes_1797215972318.jpg';
import teatroEscenarioImg from '../assets/images/teatro_dimensional_escenario_1797215972830.jpg';
import { ComicCue, StorybookAssetEntry } from '../engine/types';

export const STORYBOOK_ASSETS: Record<ComicCue['sceneKey'], StorybookAssetEntry> = {
  caperucita_bosque: {
    key: 'caperucita_bosque',
    title: 'Bosque de Cuarzo',
    imageUrl: caperucitaBosqueImg,
    palettePrimary: '#0ea5e9',
    paletteAccent: '#f59e0b',
  },
  caperucita_lobo: {
    key: 'caperucita_lobo',
    title: 'Monolito y Lobo de Obsidiana',
    imageUrl: caperucitaLoboImg,
    palettePrimary: '#38bdf8',
    paletteAccent: '#fbbf24',
  },
  observatorio_leyes: {
    key: 'observatorio_leyes',
    title: 'Observatorio de las Ocho Leyes',
    imageUrl: observatorioLeyesImg,
    palettePrimary: '#6366f1',
    paletteAccent: '#f59e0b',
  },
  teatro_escenario: {
    key: 'teatro_escenario',
    title: 'Gran Teatro Dimensional',
    imageUrl: teatroEscenarioImg,
    palettePrimary: '#38bdf8',
    paletteAccent: '#f97316',
  },
};

let sharedAudioCtx: AudioContext | null = null;

/**
 * Emite un timbre armónico breve y suave cuando cambia el cue activo (Ley de Vibración).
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
    // Silencio seguro si el navegador bloquea AudioContext antes de interacción
  }
}

export function resolveSceneForRecipeBeat(
  recipeId: string,
  universo: string,
  beatLabel: string,
  act: 1 | 2 | 3,
): StorybookAssetEntry {
  const lower = `${recipeId} ${beatLabel}`.toLowerCase();
  if (lower.includes('lobo') || lower.includes('ojos') || lower.includes('dientes') || lower.includes('puerta') || lower.includes('casa')) {
    return STORYBOOK_ASSETS.caperucita_lobo;
  }
  if (lower.includes('cazador') || lower.includes('telón') || lower.includes('catarsis') || lower.includes('teatro') || universo === 'prime-time-teatro') {
    return act === 2 && lower.includes('máscaras')
      ? STORYBOOK_ASSETS.observatorio_leyes
      : STORYBOOK_ASSETS.teatro_escenario;
  }
  if (
    lower.includes('cauchy') ||
    lower.includes('reloj') ||
    lower.includes('cuántico') ||
    lower.includes('horizonte') ||
    lower.includes('espectro') ||
    universo === 'ciencia-ficcion-futuro' ||
    universo === 'documental-dimensional'
  ) {
    return act === 3 ? STORYBOOK_ASSETS.teatro_escenario : STORYBOOK_ASSETS.observatorio_leyes;
  }
  return STORYBOOK_ASSETS.caperucita_bosque;
}

