// src/engine/TejidoVivo.ts
// Motor de Tejido Viscoelástico Vivo (SoA Stride-7) con dispersión óptica Cauchy y campo orgánico de partículas.

import { XorShift32 } from './deterministic';

export interface TejidoMaterialParams {
  cohesion: number;
  volumen: number;
  amortiguamiento: number;
  frecuenciaRespiracion: number;
  rigidez: number;
  refraccion: number;
  respuestaViento: number;
  respuestaClimax: number;
  respuestaReposo: number;
  colorBase: [number, number, number];
  colorSecundario: [number, number, number];
}

export interface TejidoStepInput {
  tSec: number;
  dtSec: number;
  tension: number;
  dissipationK: number;
  material: TejidoMaterialParams;
}

/**
 * Simulador determinista Stride-7:
 * [0]=x, [1]=y, [2]=z, [3]=vx, [4]=vy, [5]=phase, [6]=stress/luminance
 * Sin asignaciones dinámicas dentro del bucle de cuadro (zero-GC) para 60fps estables.
 */
export class TejidoVivo {
  readonly count: number;
  readonly cols: number;
  readonly rows: number;
  readonly buffer: Float32Array;
  private readonly restX: Float32Array;
  private readonly restY: Float32Array;
  private readonly restZ: Float32Array;

  constructor(seed: number, cols = 64, rows = 36) {
    this.cols = cols;
    this.rows = rows;
    this.count = cols * rows;
    this.buffer = new Float32Array(this.count * 7);
    this.restX = new Float32Array(this.count);
    this.restY = new Float32Array(this.count);
    this.restZ = new Float32Array(this.count);

    const rng = new XorShift32(seed);
    for (let r = 0; r < rows; r++) {
      const v = rows > 1 ? r / (rows - 1) : 0.5;
      for (let c = 0; c < cols; c++) {
        const u = cols > 1 ? c / (cols - 1) : 0.5;
        const idx = r * cols + c;
        const jitterX = (rng.nextFloat01() - 0.5) * 0.012;
        const jitterY = (rng.nextFloat01() - 0.5) * 0.012;
        const x = (u * 2 - 1) + jitterX;
        const y = (v * 2 - 1) + jitterY;
        const z = 0.25 + 0.5 * rng.nextFloat01();

        this.restX[idx] = x;
        this.restY[idx] = y;
        this.restZ[idx] = z;

        const base = idx * 7;
        this.buffer[base + 0] = x;
        this.buffer[base + 1] = y;
        this.buffer[base + 2] = z;
        this.buffer[base + 3] = 0;
        this.buffer[base + 4] = 0;
        this.buffer[base + 5] = rng.nextFloat01() * Math.PI * 2;
        this.buffer[base + 6] = 0.1;
      }
    }
  }

  /**
   * Evalúa un estado continuo del tejido en función de tSec (determinista para scrubbing
   * o animación en tiempo real) combinando oscilación respiratoria, viento orgánico y respuesta al clímax.
   */
  evaluateAt(input: TejidoStepInput): void {
    const { tSec, tension, dissipationK, material } = input;
    const decay = Math.exp(-2 * dissipationK * Math.min(8, tSec * 0.04));
    const breathOmega = Math.max(0.15, material.frecuenciaRespiracion) * Math.PI * 2;
    const windAmp = (0.014 + 0.052 * material.respuestaViento) * (0.45 + tension * 0.85);
    const climaxSurge = Math.pow(tension, 1.35) * material.respuestaClimax;
    const elasticCompliance = 1 - Math.min(0.92, material.rigidez * 0.72);
    const reposeMicro = material.respuestaReposo * 0.015;

    for (let i = 0; i < this.count; i++) {
      const base = i * 7;
      const rx = this.restX[i];
      const ry = this.restY[i];
      const rz = this.restZ[i];
      const phase = this.buffer[base + 5];

      // Ondas viajeras acopladas (Ley de Vibración + Ley de Ritmo)
      const waveA = Math.sin(rx * 3.1 + tSec * 1.45 + phase * 0.35);
      const waveB = Math.cos(ry * 2.7 - tSec * 1.15 + rz * 2.2);
      const breath = Math.sin(tSec * breathOmega + rx * 1.3 + ry * 0.9);

      // Remolino orgánico dependiente de la cohesión
      const swirlAngle = tSec * (0.45 + tension * 0.9) + (rx * rx + ry * ry) * 2.4;
      const swirlX = Math.cos(swirlAngle) * (1 - material.cohesion * 0.65);
      const swirlY = Math.sin(swirlAngle) * (1 - material.cohesion * 0.65);

      const dispX =
        (windAmp * waveA + reposeMicro * breath + climaxSurge * 0.038 * swirlX) *
        elasticCompliance *
        (0.65 + 0.35 * decay);
      const dispY =
        (windAmp * 0.7 * waveB +
          breath * 0.022 * material.volumen +
          climaxSurge * 0.042 * swirlY) *
        elasticCompliance;
      const dispZ = 0.18 * waveA * waveB * (0.4 + tension * 0.9);

      const nx = rx + dispX;
      const ny = ry + dispY;
      const nz = Math.max(0.05, Math.min(1.2, rz + dispZ));

      const prevX = this.buffer[base + 0];
      const prevY = this.buffer[base + 1];
      this.buffer[base + 0] = nx;
      this.buffer[base + 1] = ny;
      this.buffer[base + 2] = nz;
      this.buffer[base + 3] = nx - prevX;
      this.buffer[base + 4] = ny - prevY;

      // Energía luminosa local (caustica / stress)
      const stress = Math.min(
        1,
        Math.abs(waveA * waveB) * (0.32 + tension * 0.68) * (0.55 + material.refraccion * 0.65),
      );
      this.buffer[base + 6] = stress;
    }
  }
}
