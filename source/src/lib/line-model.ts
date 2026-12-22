import { alphaFromPeaks, alphaOf, peakAt, simulate, twinWave, type LineRun } from './physics/line';

/** The cable and its twin. The twin only reads the two peaks, never R or G. */
export class LineModel {
  R = 20;
  G = 0.008;
  /** Playback position, 0 to 1. */
  frac = 0.42;
  /** The twin's estimate, nepers per metre. */
  alpha = 0.8;
  rate = 0.26;
  noise = 0.01;
  n = 0;
  sim!: LineRun;
  nearPk = 1;
  farPk = 1;
  onReading?: () => void;
  onSim?: () => void;

  constructor() {
    this.rebuild();
    this.settle();
  }

  rebuild(): void {
    this.sim = simulate(this.R, this.G);
    this.nearPk = peakAt(this.sim, 0);
    this.farPk = peakAt(this.sim, this.sim.N);
    this.onSim?.();
  }

  reading(): void {
    const e = () => 1 + (Math.random() * 2 - 1) * this.noise;
    const a = alphaFromPeaks(this.nearPk * e(), this.farPk * e());
    this.n += 1;
    this.alpha += (a - this.alpha) * Math.max(0.12, 1 / this.n) * 0.75;
    this.onReading?.();
  }

  settle(): void {
    this.alpha = alphaFromPeaks(this.nearPk, this.farPk);
    this.onReading?.();
  }

  truth = (): number => alphaOf(this.R, this.G);
  time = (): number => this.frac * (this.sim.frames.length - 1) * this.sim.dt;

  /** Voltage on the simulated cable at x, now. */
  V = (x: number): number => {
    const f = this.sim.frames[Math.round(this.frac * (this.sim.frames.length - 1))]!;
    const u = x * this.sim.N;
    const i = Math.min(this.sim.N - 1, Math.floor(u));
    return f[i]! + (f[i + 1]! - f[i]!) * (u - i);
  };

  /** Voltage the twin predicts at x, now. */
  Vt = (x: number): number => twinWave(x, this.time(), this.alpha);

  step(dt: number): void {
    const before = this.frac;
    this.frac += dt * this.rate;
    if (before < 0.86 && this.frac >= 0.86) this.reading();
    if (this.frac >= 1) this.frac -= 1;
  }
}

export const lineModel = (): LineModel => new LineModel();
