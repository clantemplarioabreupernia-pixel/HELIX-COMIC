import { BiopixelRheologyProfile } from '../data/galdrCastBible';

export interface BiopixelArticulationState {
  scaleX: number; scaleY: number; scaleZ: number;
  pitchRad: number; yawRad: number; rollRad: number;
  phoneticAperture: number; viscoelasticLag: number; harmonicRespiration: number;
}

export function quinticSmootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function cubicPreloadEase(t: number, s = 1.70158): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * ((s + 1) * x - s);
}

export function computeIsochoricTensor(vel: number, gain: number) {
  const v = Math.max(-2.5, Math.min(2.5, vel));
  const sy = Math.max(0.65, Math.min(1.45, 1 + gain * v));
  const r = 1 / Math.sqrt(sy);
  return { sx: r, sy, sz: r };
}

export class KelvinVoigtViscoelasticIntegrator {
  private pos = 0; private vel = 0;
  step(target: number, dt: number, k: number, c: number): number {
    const f = -k * 45.0 * (this.pos - target) - c * 12.0 * this.vel;
    this.vel += f * dt; this.pos += this.vel * dt;
    return this.pos;
  }
}

export function evaluateBiopixelKinematics(p: {
  timeSec: number; beatProgress: number; acousticEnergy: number;
  dramaticTension: number; rheology: BiopixelRheologyProfile;
  integrator: KelvinVoigtViscoelasticIntegrator; dt: number;
}): BiopixelArticulationState {
  const breath = Math.sin(p.timeSec * (1.8 + p.dramaticTension * 1.4)) * 0.025;
  const pre = cubicPreloadEase(p.beatProgress);
  const sm = quinticSmootherstep(p.beatProgress);
  const velY = Math.cos(p.beatProgress * Math.PI * 2) * (0.6 + p.acousticEnergy * 1.4 + p.dramaticTension);
  const { sx, sy, sz } = computeIsochoricTensor(velY, p.rheology.isochoricDeformationGain);
  return {
    scaleX: sx, scaleY: sy, scaleZ: sz,
    pitchRad: (pre - 0.5) * 0.28 * (0.5 + p.dramaticTension) + p.acousticEnergy * 0.14,
    yawRad: Math.sin(sm * Math.PI * 2) * 0.22,
    rollRad: Math.cos(p.timeSec * 2.3) * 0.08 * (1 + p.dramaticTension),
    phoneticAperture: Math.min(1, p.acousticEnergy * p.rheology.articulationVelocityGain * 1.35),
    viscoelasticLag: p.integrator.step(velY * 0.35 + p.acousticEnergy * 0.5, p.dt, p.rheology.stiffnessK, p.rheology.dampingC),
    harmonicRespiration: breath,
  };
}
