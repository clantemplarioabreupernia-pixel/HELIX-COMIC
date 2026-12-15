// src/engine/audioSynthesizer.ts
// Sintetizador Acustico P33 Cero Pitagoras + Formantes Vocales (F1/F2) - Galdr Records

import type { PrimitiveToken } from '../data/runes';
import type { PsiHelixFrameState } from './psiHelixMaster';

const P33_PRIME_CARRIERS = Array.of(137, 131, 127, 113, 109, 107, 103, 101, 97, 89, 83, 79, 73, 71, 67, 61, 59, 53, 47, 43, 41, 37, 31, 29, 23, 19, 17, 13, 11, 7, 5, 3, 2);

export class HarmonicSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscRoot: OscillatorNode | null = null;
  private oscPrimeHarmonic: OscillatorNode | null = null;
  private oscUpperPrime: OscillatorNode | null = null;
  private oscFormant: OscillatorNode | null = null;
  private formantFilter: BiquadFilterNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private pannerLfo: StereoPannerNode | null = null;
  private isPlaying = false;
  private isMuted = false;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.ctx) return true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 960;
      this.filter.Q.value = 1.8;

      this.formantFilter = this.ctx.createBiquadFilter();
      this.formantFilter.type = 'bandpass';
      this.formantFilter.frequency.value = 480;
      this.formantFilter.Q.value = 4.2;

      this.pannerLfo = this.ctx.createStereoPanner();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;

      this.filter.connect(this.pannerLfo);
      this.formantFilter.connect(this.pannerLfo);
      this.pannerLfo.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch { return false; }
  }

  start(): void {
    if (this.isPlaying || !this.ensureContext() || !this.ctx || !this.filter || !this.formantFilter || !this.masterGain) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime;

    this.oscRoot = this.ctx.createOscillator();
    this.oscPrimeHarmonic = this.ctx.createOscillator();
    this.oscUpperPrime = this.ctx.createOscillator();
    this.oscFormant = this.ctx.createOscillator();

    this.oscRoot.type = 'sine';
    this.oscPrimeHarmonic.type = 'triangle';
    this.oscUpperPrime.type = 'sawtooth';
    this.oscFormant.type = 'sawtooth';

    // Afinacion P33 Cero Pitagoras: Base 137 Hz * razones primas puras (7/4, 11/4)
    this.oscRoot.frequency.setValueAtTime(137, now);
    this.oscPrimeHarmonic.frequency.setValueAtTime(137 * (7 / 4), now);
    this.oscUpperPrime.frequency.setValueAtTime(137 * (11 / 4), now);
    this.oscFormant.frequency.setValueAtTime(73, now);

    const g1 = this.ctx.createGain(); g1.gain.value = 0.50;
    const g2 = this.ctx.createGain(); g2.gain.value = 0.24;
    const g3 = this.ctx.createGain(); g3.gain.value = 0.14;
    const gFormant = this.ctx.createGain(); gFormant.gain.value = 0.18;

    this.oscRoot.connect(g1).connect(this.filter);
    this.oscPrimeHarmonic.connect(g2).connect(this.filter);
    this.oscUpperPrime.connect(g3).connect(this.filter);
    this.oscFormant.connect(gFormant).connect(this.formantFilter);

    this.oscRoot.start(now); this.oscPrimeHarmonic.start(now);
    this.oscUpperPrime.start(now); this.oscFormant.start(now);
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.06, now, 0.15);
    this.isPlaying = true;
  }

  stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) { this.isPlaying = false; return; }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    const nodes = Array.of(this.oscRoot, this.oscPrimeHarmonic, this.oscUpperPrime, this.oscFormant);
    setTimeout(() => {
      nodes.forEach((n) => { try { n?.stop(); n?.disconnect(); } catch { /* noop */ } });
    }, 180);
    this.oscRoot = null; this.oscPrimeHarmonic = null; this.oscUpperPrime = null; this.oscFormant = null;
    this.isPlaying = false;
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.isPlaying ? 0.06 : 0, this.ctx.currentTime, 0.08);
    }
  }

  update(tension: number, dissipationK: number, tSec: number, psiState?: PsiHelixFrameState): void {
    if (!this.isPlaying || !this.ctx || !this.filter || !this.masterGain || !this.oscRoot || !this.oscPrimeHarmonic || !this.oscUpperPrime) return;
    const now = this.ctx.currentTime;
    const clampedTension = Math.max(0, Math.min(1, tension));
    const decay = psiState?.musica432.dampingEnvelope ?? Math.exp(-2 * dissipationK * Math.min(10, tSec * 0.03));

    const primeIdx = Math.min(P33_PRIME_CARRIERS.length - 1, Math.floor(clampedTension * 12));
    const primeBase = P33_PRIME_CARRIERS[primeIdx] * (psiState ? 1.5 : 1.0);

    this.oscRoot.frequency.setTargetAtTime(Math.max(73, primeBase), now, 0.11);
    this.oscPrimeHarmonic.frequency.setTargetAtTime(Math.max(113, primeBase * (7 / 4)), now, 0.11);
    this.oscUpperPrime.frequency.setTargetAtTime(Math.max(157, primeBase * (11 / 4)), now, 0.13);

    if (this.oscFormant && this.formantFilter && psiState) {
      this.oscFormant.frequency.setTargetAtTime(primeBase * 0.5, now, 0.12);
      const fCenter = Math.max(220, Math.min(2800, (psiState.vozFormantes.f1Hz + psiState.vozFormantes.f2Hz) * 0.5));
      this.formantFilter.frequency.setTargetAtTime(fCenter, now, 0.1);
      this.formantFilter.Q.setTargetAtTime(2.5 + psiState.vozFormantes.jawOpen * 8, now, 0.1);
    }
    if (this.pannerLfo && psiState) {
      this.pannerLfo.pan.setTargetAtTime(Math.max(-0.55, Math.min(0.55, psiState.video6D.blochSpinor[0] * 0.45)), now, 0.14);
    }

    this.filter.frequency.setTargetAtTime(420 + clampedTension * 1950 * decay, now, 0.12);
    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.036 + clampedTension * 0.055 * (0.7 + 0.3 * decay), now, 0.1);
  }

  triggerCueChime(tension = 0.5, freqOverride?: number): void {
    if (this.isMuted || !this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = freqOverride ?? 137 * (1 + Math.max(0, Math.min(1, tension)) * (7 / 4));
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (11 / 8), now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.48);
    } catch { /* noop */ }
  }

  auditionPrimeToken(token: PrimitiveToken): void {
    if (this.isMuted || !this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    try {
      const now = this.ctx.currentTime;
      const carrier = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const formantOsc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      const pFreq = token.prime * 3.0; // Frecuencia prima pura Cero Pitagoras
      carrier.type = 'sine'; carrier.frequency.setValueAtTime(pFreq, now);
      harmonic.type = 'triangle'; harmonic.frequency.setValueAtTime(pFreq * (7 / 4), now);
      formantOsc.type = 'sawtooth'; formantOsc.frequency.setValueAtTime(pFreq * 0.5, now);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(token.formants.f1Hz, now);
      bp.frequency.exponentialRampToValueAtTime(token.formants.f2Hz * 0.65, now + 0.45);
      bp.Q.value = 4.5;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      const gForm = this.ctx.createGain(); gForm.gain.value = 0.28;
      const gHarm = this.ctx.createGain(); gHarm.gain.value = 0.22;

      carrier.connect(gain); harmonic.connect(gHarm).connect(gain);
      formantOsc.connect(bp).connect(gForm).connect(gain);
      gain.connect(this.ctx.destination);

      carrier.start(now); harmonic.start(now); formantOsc.start(now);
      carrier.stop(now + 0.75); harmonic.stop(now + 0.75); formantOsc.stop(now + 0.75);
    } catch { /* noop */ }
  }
}
