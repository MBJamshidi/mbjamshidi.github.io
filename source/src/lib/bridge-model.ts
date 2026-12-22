import { unitDeflection, updateCompliance, TO_MM, type Load } from './physics/beam';

export const SENS = [0.25, 0.5, 0.75];
/** Bending is drawn this many times larger than calculated. */
export const EXAG = 120;

interface Vehicle {
  x: number;
  v: number;
  P: number;
  len: number;
  z: number;
}

/** The bridge and its twin. The twin only ever reads `meas`, never `loss`. */
export class BridgeModel {
  /** True stiffness loss in percent, set by the slider. */
  loss = 0;
  /** The twin's estimate of compliance, 1 when undamaged. */
  c = 1;
  clock = 0;
  meas = [0, 0, 0];
  gapS = 0;
  toMM = TO_MM;
  EXAG = EXAG;
  onIterate?: () => void;
  vehicles: Vehicle[] = [
    { x: 0.42, v: 0.062, P: 1, len: 1, z: 0.3 },
    { x: 0.52, v: 0.062, P: 0.35, len: 0.44, z: 0.3 },
    { x: 0.78, v: -0.075, P: 0.35, len: 0.44, z: -0.3 },
  ];

  constructor() {
    this.sample(false);
  }

  loads = (): Load[] => this.vehicles.map((v) => ({ a: v.x, P: v.P }));
  /** True stiffness as a fraction. */
  k = (): number => 1 - this.loss / 100;
  unit = (x: number): number => unitDeflection(x, this.loads());

  sample(noise: boolean): Load[] {
    const loads = this.loads();
    this.meas = SENS.map((x) => (unitDeflection(x, loads) / this.k()) * (1 + (noise ? (Math.random() * 2 - 1) * 0.02 : 0)));
    return loads;
  }

  /** Root-mean-square gap between the twin and the sensors, in millimetres. */
  gap(): number {
    const loads = this.loads();
    return Math.sqrt(SENS.reduce((s, x, i) => s + (this.meas[i]! - this.c * unitDeflection(x, loads)) ** 2, 0) / 3) * TO_MM;
  }

  iterate(): void {
    const loads = this.sample(true);
    this.c = updateCompliance(this.c, SENS, this.meas, loads);
  }

  /** Jump to the converged answer. Used when motion is off. */
  settle(): void {
    this.sample(false);
    for (let i = 0; i < 60; i++) this.c = updateCompliance(this.c, SENS, this.meas, this.loads());
  }

  step(dt: number): void {
    for (const v of this.vehicles) {
      v.x += v.v * dt;
      if (v.x > 1.2) v.x = -0.2;
      if (v.x < -0.2) v.x = 1.2;
    }
    this.clock += dt;
    while (this.clock > 0.1) {
      this.clock -= 0.1;
      this.iterate();
      this.onIterate?.();
    }
  }
}

export const makeModel = (): BridgeModel => new BridgeModel();
