/** Lossy telegrapher equations, leapfrog finite differences.
 *  L', C', length and impedance follow the benchmark line in the Computation 2026 paper. */
export const LINE = { L: 2.5e-7, C: 1e-10, len: 1, Z0: 50, c: 2e8 };

export interface LineRun {
  frames: Float32Array[];
  dt: number;
  N: number;
}

/** Attenuation in nepers per metre for small losses and matched ends. */
export const alphaOf = (R: number, G: number): number => R / (2 * LINE.Z0) + (G * LINE.Z0) / 2;

const T0 = 1.8e-9;
const SIG = 0.42e-9;
export const pulse = (t: number): number => Math.exp(-((t - T0) ** 2) / (2 * SIG * SIG));

export function simulate(R: number, G: number, { N = 160, T = 9e-9 } = {}): LineRun {
  const dx = LINE.len / N;
  const dt = dx / LINE.c;
  const steps = Math.round(T / dt);
  const V = new Float64Array(N + 1);
  const I = new Float64Array(N);
  const frames: Float32Array[] = [];
  const a = LINE.L / dt;
  const b = LINE.C / dt;
  for (let n = 0; n <= steps; n++) {
    frames.push(Float32Array.from(V));
    for (let i = 0; i < N; i++) I[i] = ((a - R / 2) * I[i]! - (V[i + 1]! - V[i]!) / dx) / (a + R / 2);
    for (let i = 1; i < N; i++) V[i] = ((b - G / 2) * V[i]! - (I[i]! - I[i - 1]!) / dx) / (b + G / 2);
    // Half cells at both ends, 50 ohm source and 50 ohm load. The source is 2 V so the line sees 1 V.
    const h = 2 / (dx * LINE.Z0);
    const e = 2 * pulse((n + 0.5) * dt);
    V[0] = ((b - G / 2 - h / 2) * V[0]! - (2 / dx) * I[0]! + h * e) / (b + G / 2 + h / 2);
    V[N] = ((b - G / 2 - h / 2) * V[N]! + (2 / dx) * I[N - 1]!) / (b + G / 2 + h / 2);
  }
  return { frames, dt, N };
}

export const twinWave = (x: number, t: number, alpha: number): number => pulse(t - x / LINE.c) * Math.exp(-alpha * x);
export const peakAt = (run: LineRun, i: number): number => run.frames.reduce((m, f) => Math.max(m, f[i]!), 0);
export const alphaFromPeaks = (near: number, far: number): number => Math.log(near / far) / LINE.len;
