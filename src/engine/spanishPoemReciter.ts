// src/engine/spanishPoemReciter.ts
// Motor de locución bilingüe (Inglés nativo + Subtítulos y recitación en Español) para GALDR TV,
// sincronización labial visémica con Ψ_HELIX(t) y respuestas en vivo por Videollamada.

import { Recipe } from '../comic.schema';
import { evaluatePsiHelixForRecipe, PsiHelixFrameState } from './psiHelixMaster';
import { LanguageMode } from './types';

export type PoeticGestureMood = 'open_palm' | 'heart_inward' | 'reach_light' | 'contemplative';

export interface PoemStanza {
  index: number;
  startSec: number;
  endSec: number;
  act: 1 | 2 | 3;
  lines: string[];
  linesEn: string[];
  spokenText: string;
  spokenTextEn: string;
  gesture: PoeticGestureMood;
  dominantPrime: number;
  wavelengthNm: number;
  noteName: string;
}

export interface VisemeTelemetry {
  jawOpen: number;
  lipRound: number;
  lipSpread: number;
  browLift: number;
  headTiltX: number;
  headTurnY: number;
  gestureMood: PoeticGestureMood;
  gestureIntensity: number;
  activeChar: string;
  activeWord: string;
  activeWordIndex: number;
  stanzaProgress: number;
}

interface BilingualStanzaPair {
  es: string[];
  en: string[];
}

const CANONICAL_GALDR_STANZAS: Record<string, BilingualStanzaPair[]> = {
  'galdr-despertar-yggdrasil': [
    {
      es: [
        'Bajo la aurora boreal despierta el fresno Yggdrasil,',
        'treinta y tres números primos cantan en el hielo eterno;',
        'cada raíz de cuarzo guarda un pulso exacto y sutil',
        'que une el cielo de Asgard con el latido moderno.',
      ],
      en: [
        'Beneath the northern aurora ancient Yggdrasil awakes,',
        'Thirty-three prime numbers sing across the crystal frost;',
        'Each glowing branch of quartz an exact meridian makes',
        'Where mythic tongue and living math are nevermore lost.',
      ],
    },
    {
      es: [
        'Bragi el Skáld enciende la emisión de GALDR TV:',
        'veintiocho bytes por celda en memoria Pauli sin pausa;',
        'lo que arriba verifica la lógica SMT',
        'abajo brilla en biopiel con su primera causa.',
      ],
      en: [
        'Bragi the Skald ignites the live GALDR TV broadcast stream:',
        'Twenty-eight compact bytes per cell with zero garbage pause;',
        'What formal logic proves above becomes a living beam',
        'Of subsurface human light obeying Cauchy’s laws.',
      ],
    },
    {
      es: [
        'En la fragua de Sindri el oro prismático respira,',
        'cuatrocientos treinta y dos hercios tiemblan en la llama;',
        'el yunque de obsidiana en armonía gira',
        'y el puente Bifröst abre su espectro en la trama.',
      ],
      en: [
        'Inside the forge of Sindri molten crystal gold draws breath,',
        'Four hundred thirty-two hertz resonates through stone and flame;',
        'The obsidian anvil conquers silence, drift, and death',
        'While Bifrost paints the visible spectrum in a single frame.',
      ],
    },
    {
      es: [
        'El ojo de Mímir escucha la voz del espectador:',
        'en inglés o español responde al instante en escena;',
        'sin alucinación ni nube, con íntegro rigor,',
        'el verso y la ciencia se funden en voz serena.',
      ],
      en: [
        'The well of Mímir listens to your voice across the call:',
        'In fluent English or Spanish we answer face to face;',
        'Zero cloud drift and zero noise inside our crystal hall,',
        'Where ancient runic poetry and silicon embrace.',
      ],
    },
  ],
  'noticiero-galdr-tv': [
    {
      es: [
        'Bienvenidos al Noticiero Central de GALDR TV en vivo,',
        'emitido desde recetas HELIX de apenas diecisiete kilobytes.',
        'La pantalla sintetiza luz Cauchy en flujo continuo',
        'ahorrando más del ochenta por ciento de GPU en cada byte.',
      ],
      en: [
        'Welcome to the GALDR TV live headline broadcast tonight,',
        'Streamed from parametric HELIX scripts of seventeen kilobytes.',
        'Your display renders Cauchy optics in pure real-time light',
        'Saving over eighty percent compute while staying razor bright.',
      ],
    },
    {
      es: [
        'Nuestro estudio bilingüe une historia anglosajona y ciencia,',
        'las treinta y tres runas Futhorc sobre el anillo P₃₃;',
        'conéctate por videollamada para preguntar con total presencia',
        'y comprobar cada fórmula en el grafo de verdad SMT.',
      ],
      en: [
        'Our bilingual desk unites Anglo-Saxon heritage and math,',
        'Thirty-three Futhorc runes anchored on the exact P₃₃ ring;',
        'Join our live video call to converse directly on this path',
        'And witness verified proofs in every spoken line we bring.',
      ],
    },
  ],
  'forja-sindri-comic3d': [
    {
      es: [
        'Golpea el martillo de Brokkr en la caverna encendida,',
        'cada chispa sigue las leyes de Navier-Stokes y Kelvin-Voigt;',
        'el cómic tridimensional cobra existencia vívida',
        'desde un único tensor entero Q16.16.',
      ],
      en: [
        'The hammer of Brokkr rings inside the deep subterranean hearth,',
        'Each ember obeys Navier-Stokes and Kelvin-Voigt elasticity;',
        'Three-dimensional GALDR Comic brings new legend into birth',
        'From one exact fixed-point tensor of total unity.',
      ],
    },
  ],
  'cronicas-33-runas': [
    {
      es: [
        'Desde Fehu hasta Stan, treinta y tres signos tallados,',
        'un puente antiguo entre la lengua nórdica e inglesa;',
        'cada primo gobierna un color y un tono sagrados',
        'en el observatorio circular donde el tiempo reposa.',
      ],
      en: [
        'From Fehu through Stan stand thirty-three ancient carved signs,',
        'A living bridge uniting Old Norse and Anglo-Saxon lore;',
        'Each prime commands a wavelength and harmonic note that shines',
        'Inside our basalt monolith hall beside the northern shore.',
      ],
    },
  ],
};

function buildDynamicBilingualFromRecipe(recipe: Recipe): BilingualStanzaPair[] {
  const beats = recipe.vibration.beats;
  const groups: BilingualStanzaPair[] = [];
  const step = Math.max(1, Math.ceil(beats.length / 4));

  for (let i = 0; i < beats.length; i += step) {
    const b0 = beats[i];
    const psi = evaluatePsiHelixForRecipe(recipe, b0?.t ?? 0);
    const mat = psi.materiaViscoQ16.material.nombre;
    groups.push({
      es: [
        `Acto ${b0?.act ?? 1}: la luz de ${psi.imagenCauchy.wavelengthNm} nm ilumina la escena,`,
        `${b0?.label ?? 'la transmisión GALDR TV avanza en equilibrio'},`,
        `mientras ${mat.toLowerCase()} vibra en ${psi.musica432.noteName} (${psi.musica432.fundamentalHz.toFixed(1)} Hz).`,
      ],
      en: [
        `Act ${b0?.act ?? 1}: spectral light at ${psi.imagenCauchy.wavelengthNm} nm awakens the frame,`,
        `Driven by HELIX prime p=${psi.dominantToken.prime} (${psi.dominantToken.glyph}) and Pauli-SoA 28-byte memory,`,
        `Resonating in ${psi.musica432.noteName} at ${psi.musica432.fundamentalHz.toFixed(1)} Hz on GALDR TV.`,
      ],
    });
  }
  return groups.length > 0 ? groups : CANONICAL_GALDR_STANZAS['galdr-despertar-yggdrasil'];
}

export function buildSpanishPoemForRecipe(
  recipe: Recipe,
  customLinesText?: string,
): PoemStanza[] {
  const totalSec = Math.max(12, recipe.vibration.durationMs / 1000);
  const stanzasSource: BilingualStanzaPair[] = customLinesText?.trim()
    ? customLinesText
        .trim()
        .split(/\n\s*\n/)
        .map((block) => {
          const lines = block
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          return { es: lines, en: lines };
        })
        .filter((g) => g.es.length > 0)
    : (CANONICAL_GALDR_STANZAS[recipe.id] ?? buildDynamicBilingualFromRecipe(recipe));

  const count = Math.max(1, stanzasSource.length);
  const segDur = totalSec / count;
  const moods: PoeticGestureMood[] = [
    'open_palm',
    'contemplative',
    'reach_light',
    'heart_inward',
  ];

  return stanzasSource.map((pair, idx) => {
    const startSec = Number((idx * segDur).toFixed(2));
    const endSec = Number(((idx + 1) * segDur).toFixed(2));
    const midSec = (startSec + endSec) * 0.5;
    const psi = evaluatePsiHelixForRecipe(recipe, midSec);
    const act: 1 | 2 | 3 = idx < count / 3 ? 1 : idx < (2 * count) / 3 ? 2 : 3;

    return {
      index: idx,
      startSec,
      endSec,
      act,
      lines: pair.es,
      linesEn: pair.en,
      spokenText: pair.es.join(' '),
      spokenTextEn: pair.en.join(' '),
      gesture: moods[(idx + (psi.verdadMerkle.mirrorParity > 0 ? 0 : 1)) % moods.length],
      dominantPrime: psi.dominantToken.prime,
      wavelengthNm: psi.imagenCauchy.wavelengthNm,
      noteName: psi.musica432.noteName,
    };
  });
}

export function findStanzaAtTime(stanzas: PoemStanza[], tSec: number): PoemStanza {
  for (const s of stanzas) {
    if (tSec >= s.startSec && tSec < s.endSec) return s;
  }
  return stanzas[stanzas.length - 1];
}

function charToViseme(ch: string): { jaw: number; round: number; spread: number } {
  const c = ch.toLowerCase();
  if (c === 'a' || c === 'á') return { jaw: 0.92, round: 0.14, spread: 0.25 };
  if (c === 'e' || c === 'é') return { jaw: 0.56, round: 0.08, spread: 0.78 };
  if (c === 'i' || c === 'í' || c === 'y') return { jaw: 0.34, round: 0.04, spread: 0.92 };
  if (c === 'o' || c === 'ó') return { jaw: 0.68, round: 0.88, spread: 0.05 };
  if (c === 'u' || c === 'ú' || c === 'ü' || c === 'w') return { jaw: 0.36, round: 0.96, spread: 0.0 };
  if ('mbp'.includes(c)) return { jaw: 0.02, round: 0.12, spread: 0.0 };
  if ('fv'.includes(c)) return { jaw: 0.18, round: 0.28, spread: 0.15 };
  if ('szcçjxh'.includes(c)) return { jaw: 0.26, round: 0.18, spread: 0.52 };
  if ('lrndtkqgñ'.includes(c)) return { jaw: 0.42, round: 0.22, spread: 0.3 };
  return { jaw: 0.08, round: 0.1, spread: 0.12 };
}

export function analyzeSpanishPhonemeFrame(
  stanza: PoemStanza,
  tSec: number,
  isSpeaking: boolean,
  psiState: PsiHelixFrameState,
  speechBoundaryCharIndex: number | null,
  languageMode: LanguageMode = 'bilingual',
  liveOverrideText?: string | null,
  liveOverrideMood?: PoeticGestureMood | null,
): VisemeTelemetry {
  const span = Math.max(0.5, stanza.endSec - stanza.startSec);
  const stanzaProgress = Math.max(0, Math.min(1, (tSec - stanza.startSec) / span));
  const defaultText =
    languageMode === 'en' || languageMode === 'bilingual'
      ? stanza.spokenTextEn || stanza.spokenText
      : stanza.spokenText;
  const text = (liveOverrideText && liveOverrideText.trim()) || defaultText || 'HELIX live broadcast.';
  const words = text.split(/\s+/).filter(Boolean);

  let charIdx = Math.floor(stanzaProgress * Math.max(1, text.length - 1));
  if (speechBoundaryCharIndex !== null && speechBoundaryCharIndex >= 0) {
    const syllabicDrift = Math.floor((tSec * 9.5) % 5);
    charIdx = Math.min(text.length - 1, speechBoundaryCharIndex + syllabicDrift);
  } else if (liveOverrideText && isSpeaking) {
    charIdx = Math.floor((tSec * 14) % Math.max(1, text.length));
  }

  const activeChar = text[charIdx] ?? 'a';
  const before = text.slice(0, Math.max(1, charIdx + 1));
  const activeWordIndex = Math.max(
    0,
    Math.min(words.length - 1, before.trim().split(/\s+/).length - 1),
  );
  const activeWord = words[activeWordIndex] ?? '';

  if (!isSpeaking) {
    return {
      jawOpen: 0.04,
      lipRound: 0.08,
      lipSpread: 0.16,
      browLift: 0.12 + Math.abs(psiState.psiNormalized) * 0.15,
      headTiltX: Math.sin(tSec * 0.6) * 0.03,
      headTurnY: Math.sin(tSec * 0.4) * 0.06,
      gestureMood: liveOverrideMood ?? stanza.gesture,
      gestureIntensity: 0.35,
      activeChar: '·',
      activeWord,
      activeWordIndex,
      stanzaProgress,
    };
  }

  const v = charToViseme(activeChar);
  const syllablePulse = 0.72 + 0.28 * Math.sin(tSec * 14.5 + charIdx * 0.7);
  const isPauseChar = /[,.;:¡!¿?—\-]/.test(activeChar);
  const amp = isPauseChar ? 0.14 : syllablePulse;

  const jawOpen = Math.min(1, v.jaw * amp + psiState.vozFormantes.jawOpen * 0.25);
  const lipRound = Math.min(1, v.round * (0.7 + 0.3 * syllablePulse));
  const lipSpread = Math.min(1, v.spread * (0.7 + 0.3 * syllablePulse));
  const stressAccent = /[áéíóúÁÉÍÓÚ¡!A-Z]/.test(activeChar) ? 0.32 : 0.14;
  const browLift = Math.min(
    1,
    stressAccent + Math.abs(Math.sin(tSec * 1.9)) * 0.28 + psiState.vozFormantes.jawOpen * 0.3,
  );

  return {
    jawOpen,
    lipRound,
    lipSpread,
    browLift,
    headTiltX: Math.sin(tSec * 1.55) * 0.065 + stressAccent * 0.05,
    headTurnY: Math.sin(tSec * 0.85) * 0.12,
    gestureMood: liveOverrideMood ?? stanza.gesture,
    gestureIntensity: 0.65 + Math.abs(psiState.psiNormalized) * 0.35,
    activeChar,
    activeWord,
    activeWordIndex,
    stanzaProgress,
  };
}

/**
 * Controlador de síntesis de voz bilingüe (Inglés nativo + Español) para GALDR TV y Videollamada.
 */
export class SpanishVoiceReciter {
  private selectedVoiceEs: SpeechSynthesisVoice | null = null;
  private selectedVoiceEn: SpeechSynthesisVoice | null = null;
  private lastSpokenKey: string | null = null;
  private boundaryCharIndex: number | null = null;

  public refreshVoices(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const esVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
    this.selectedVoiceEs =
      esVoices.find((v) => /natural|neural|google|microsoft|paulina|monica|helena|jorge|elvira/i.test(v.name)) ??
      esVoices.find((v) => v.lang.toLowerCase() === 'es-es') ??
      esVoices[0] ??
      null;

    const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    this.selectedVoiceEn =
      enVoices.find((v) => /natural|neural|google|microsoft|aria|jenny|ryan|libby|sonia|daniel/i.test(v.name)) ??
      enVoices.find((v) => v.lang.toLowerCase() === 'en-gb') ??
      enVoices.find((v) => v.lang.toLowerCase() === 'en-us') ??
      enVoices[0] ??
      null;

    return this.selectedVoiceEn ?? this.selectedVoiceEs;
  }

  public getBoundaryCharIndex(): number | null {
    return this.boundaryCharIndex;
  }

  public speakText(
    text: string,
    lang: 'en' | 'es',
    muted: boolean,
    rate = 0.96,
    onBoundary?: (charIdx: number) => void,
    onEnd?: () => void,
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || muted || !text.trim()) {
      onEnd?.();
      return;
    }

    this.lastSpokenKey = `live:${lang}:${text}`;
    this.boundaryCharIndex = 0;

    try {
      window.speechSynthesis.cancel();
      if (!this.selectedVoiceEn || !this.selectedVoiceEs) {
        this.refreshVoices();
      }
      const voice = lang === 'en' ? this.selectedVoiceEn : this.selectedVoiceEs;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = voice?.lang || (lang === 'en' ? 'en-GB' : 'es-ES');
      if (voice) utter.voice = voice;
      utter.rate = Math.max(0.75, Math.min(1.25, rate));
      utter.pitch = lang === 'en' ? 0.98 : 0.96;
      utter.volume = 1.0;

      utter.onboundary = (ev) => {
        if (typeof ev.charIndex === 'number') {
          this.boundaryCharIndex = ev.charIndex;
          onBoundary?.(ev.charIndex);
        }
      };
      utter.onend = () => {
        this.boundaryCharIndex = null;
        onEnd?.();
      };
      utter.onerror = () => {
        this.boundaryCharIndex = null;
        onEnd?.();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      onEnd?.();
    }
  }

  public speakStanzaIfChanged(
    stanza: PoemStanza,
    muted: boolean,
    rate = 0.94,
    onBoundary?: (charIdx: number) => void,
    languageMode: LanguageMode = 'bilingual',
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (muted) {
      this.stop();
      return;
    }

    const speakEn = languageMode === 'en' || languageMode === 'bilingual';
    const text = speakEn ? stanza.spokenTextEn : stanza.spokenText;
    const key = `${stanza.index}:${languageMode}:${text}`;
    if (this.lastSpokenKey === key) return;
    this.lastSpokenKey = key;
    this.boundaryCharIndex = 0;

    try {
      window.speechSynthesis.cancel();
      if (!this.selectedVoiceEn || !this.selectedVoiceEs) {
        this.refreshVoices();
      }
      const voice = speakEn ? this.selectedVoiceEn : this.selectedVoiceEs;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = voice?.lang || (speakEn ? 'en-GB' : 'es-ES');
      if (voice) utter.voice = voice;
      utter.rate = Math.max(0.75, Math.min(1.25, rate));
      utter.pitch = 0.96;
      utter.volume = 1.0;

      utter.onboundary = (ev) => {
        if (typeof ev.charIndex === 'number') {
          this.boundaryCharIndex = ev.charIndex;
          onBoundary?.(ev.charIndex);
        }
      };
      utter.onend = () => {
        this.boundaryCharIndex = null;
      };

      window.speechSynthesis.speak(utter);
    } catch {
      // Silencio seguro en sandbox
    }
  }

  public stop(): void {
    this.lastSpokenKey = null;
    this.boundaryCharIndex = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignorar
      }
    }
  }
}
