// src/engine/audioSynthesizer.ts
// Sintetizador Armónico Pitagórico 432 Hz + Formantes Vocales (F1/F2) en tiempo real desde Ψ_HELIX(t)

import type { PrimitiveToken } from '../data/runes';
import type { PsiHelixFrameState } from './psiHelixMaster';

export class HarmonicSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscRoot: OscillatorNode | null = null;
  private oscFifth: OscillatorNode | null = null;
  private oscOctave: OscillatorNode | null = null;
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 920;
      this.filter.Q.value = 1.6;

      this.formantFilter = this.ctx.createBiquadFilter();
      this.formantFilter.type = 'bandpass';
      this.formantFilter.frequency.value = 480;
      this.formantFilter.Q.value = 4.2;

      this.pannerLfo = this.ctx.createStereoPanner();
      this.pannerLfo.pan.value = 0;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;

      this.filter.connect(this.pannerLfo);
      this.formantFilter.connect(this.pannerLfo);
      this.pannerLfo.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  start(): void {
    if (this.isPlaying) return;
    if (!this.ensureContext() || !this.ctx || !this.filter || !this.formantFilter || !this.masterGain) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.oscRoot = this.ctx.createOscillator();
    this.oscFifth = this.ctx.createOscillator();
    this.oscOctave = this.ctx.createOscillator();
    this.oscFormant = this.ctx.createOscillator();

    this.oscRoot.type = 'sine';
    this.oscFifth.type = 'triangle';
    this.oscOctave.type = 'sine';
    this.oscFormant.type = 'sawtooth';

    this.oscRoot.frequency.setValueAtTime(216, now);
    this.oscFifth.frequency.setValueAtTime(324, now);
    this.oscOctave.frequency.setValueAtTime(432, now);
    this.oscFormant.frequency.setValueAtTime(144, now);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    const gFormant = this.ctx.createGain();
    g1.gain.value = 0.50;
    g2.gain.value = 0.24;
    g3.gain.value = 0.16;
    gFormant.gain.value = 0.18;

    this.oscRoot.connect(g1).connect(this.filter);
    this.oscFifth.connect(g2).connect(this.filter);
    this.oscOctave.connect(g3).connect(this.filter);
    this.oscFormant.connect(gFormant).connect(this.formantFilter);

    this.oscRoot.start(now);
    this.oscFifth.start(now);
    this.oscOctave.start(now);
    this.oscFormant.start(now);

    this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.06, now, 0.15);
    this.isPlaying = true;
  }

  stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) {
      this.isPlaying = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    const r = this.oscRoot;
    const f = this.oscFifth;
    const o = this.oscOctave;
    const fm = this.oscFormant;
    setTimeout(() => {
      try {
        r?.stop();
        f?.stop();
        o?.stop();
        fm?.stop();
        r?.disconnect();
        f?.disconnect();
        o?.disconnect();
        fm?.disconnect();
      } catch {
        // Ignorar si ya fueron detenidos
      }
    }, 180);
    this.oscRoot = null;
    this.oscFifth = null;
    this.oscOctave = null;
    this.oscFormant = null;
    this.isPlaying = false;
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.isPlaying ? 0.06 : 0, now, 0.08);
    }
  }

  update(
    tension: number,
    dissipationK: number,
    tSec: number,
    psiState?: PsiHelixFrameState,
  ): void {
    if (!this.isPlaying || !this.ctx || !this.filter || !this.masterGain) return;
    if (!this.oscRoot || !this.oscFifth || !this.oscOctave) return;

    const now = this.ctx.currentTime;
    const clampedTension = Math.max(0, Math.min(1, tension));
    const decay =
      psiState?.musica432.dampingEnvelope ??
      Math.exp(-2 * dissipationK * Math.min(10, tSec * 0.03));

    if (psiState) {
      // Conducción 100% unificada desde la Ecuación Maestra Ψ_HELIX(t)
      const rootHz = Math.max(80, psiState.musica432.octaveHz); // sub-octava cálida (f_k / 2)
      const fifthHz = Math.max(120, psiState.musica432.fundamentalHz);
      const dualHz = Math.max(160, psiState.musica432.dualPrimeHz);

      this.oscRoot.frequency.setTargetAtTime(rootHz, now, 0.11);
      this.oscFifth.frequency.setTargetAtTime(fifthHz, now, 0.11);
      this.oscOctave.frequency.setTargetAtTime(dualHz, now, 0.13);

      if (this.oscFormant && this.formantFilter) {
        this.oscFormant.frequency.setTargetAtTime(rootHz * 0.5, now, 0.12);
        const fCenter = Math.max(220, Math.min(2800, (psiState.vozFormantes.f1Hz + psiState.vozFormantes.f2Hz) * 0.5));
        this.formantFilter.frequency.setTargetAtTime(fCenter, now, 0.1);
        this.formantFilter.Q.setTargetAtTime(2.5 + psiState.vozFormantes.jawOpen * 8, now, 0.1);
      }
      if (this.pannerLfo) {
        const pan = Math.max(-0.55, Math.min(0.55, psiState.video6D.blochSpinor[0] * 0.45));
        this.pannerLfo.pan.setTargetAtTime(pan, now, 0.14);
      }
    } else {
      const baseHz = 144 + clampedTension * 72;
      this.oscRoot.frequency.setTargetAtTime(baseHz, now, 0.12);
      this.oscFifth.frequency.setTargetAtTime(baseHz * 1.5, now, 0.12);
      this.oscOctave.frequency.setTargetAtTime(baseHz * (clampedTension > 0.72 ? 2.25 : 3.0), now, 0.14);
    }

    const cutoff = 420 + clampedTension * 1850 * decay;
    this.filter.frequency.setTargetAtTime(cutoff, now, 0.12);

    const targetGain = this.isMuted ? 0 : 0.036 + clampedTension * 0.052 * (0.7 + 0.3 * decay);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.1);
  }

  triggerCueChime(tension = 0.5, freqOverride?: number): void {
    if (this.isMuted) return;
    if (!this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const freq = freqOverride ?? 432 + Math.max(0, Math.min(1, tension)) * 324;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.28);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    } catch {
      // Silencio seguro si no hay interacción previa
    }
  }

  /**
   * Audiciona instantáneamente un primo P_33 unificado (tono 432 Hz + formante vocal F1/F2 + polaridad Cauchy).
   */
  auditionPrimeToken(token: PrimitiveToken): void {
    if (this.isMuted) return;
    if (!this.ensureContext() || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    try {
      const now = this.ctx.currentTime;
      const carrier = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const formantOsc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(token.frequency432Hz, now);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(token.frequency432Hz * 1.5, now);

      formantOsc.type = 'sawtooth';
      formantOsc.frequency.setValueAtTime(token.frequency432Hz * 0.25, now);

      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(token.formants.f1Hz, now);
      bp.frequency.exponentialRampToValueAtTime(token.formants.f2Hz * 0.65, now + 0.45);
      bp.Q.value = 4.5;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      const gForm = this.ctx.createGain();
      gForm.gain.value = 0.28;
      const gHarm = this.ctx.createGain();
      gHarm.gain.value = 0.22;

      carrier.connect(gain);
      harmonic.connect(gHarm).connect(gain);
      formantOsc.connect(bp).connect(gForm).connect(gain);
      gain.connect(this.ctx.destination);

      carrier.start(now);
      harmonic.start(now);
      formantOsc.start(now);
      carrier.stop(now + 0.75);
      harmonic.stop(now + 0.75);
      formantOsc.stop(now + 0.75);
    } catch {
      // Silencio seguro
    }
  }
}
