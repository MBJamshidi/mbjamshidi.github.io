import { expect, test } from 'vitest';
import { phi, updateCompliance, unitDeflection } from '../../src/lib/physics/beam';
import { simulate, alphaOf, peakAt, alphaFromPeaks, twinWave } from '../../src/lib/physics/line';
import { monod } from '../../src/lib/physics/monod';
import { kalman } from '../../src/lib/physics/kalman';
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
const S = [0.25, 0.5, 0.75];
test('midspan point load gives PL^3/48EI', () => expect(phi(0.5, 0.5)).toBeCloseTo(1 / 48, 10));
test('deflection is reciprocal and zero at supports', () => {
  expect(phi(0.3, 0.7)).toBeCloseTo(phi(0.7, 0.3), 12); expect(phi(0, 0.4)).toBe(0); expect(phi(1, 0.4)).toBeCloseTo(0, 12);
});
test.each([0, 10, 20, 30, 40])('recovers %i%% stiffness loss within 5%% (200 noisy runs, moving loads)', (loss) => {
  const k = 1 - loss / 100;
  for (let s = 1; s <= 200; s++) {
    const r = rng(s * 7919); let c = 1 / (loss ? 1 : 0.7);
    for (let n = 0; n < 40; n++) {
      const loads = [{ a: (0.1 + n * 0.02) % 1, P: 1 }, { a: (0.6 + n * 0.02) % 1, P: 0.35 }];
      c = updateCompliance(c, S, S.map((x) => (unitDeflection(x, loads) / k) * (1 + 0.02 * r())), loads);
    }
    expect(Math.abs(1 / c / k - 1)).toBeLessThan(0.05);
  }
});
test.each([[0.1, 1e-5], [40, 0], [0, 0.016], [20, 0.008]])('line R=%f G=%f decays at the analytic rate', (R, G) => {
  const s = simulate(R, G); const a = alphaFromPeaks(peakAt(s, 0), peakAt(s, s.N));
  expect(Math.abs(a - alphaOf(R, G))).toBeLessThan(0.03);
});
test('twin wave matches the simulated line for an even split', () => {
  const s = simulate(20, 0.008), n = Math.round(4.6e-9 / s.dt); let m = 0;
  s.frames[n]!.forEach((v, i) => (m = Math.max(m, Math.abs(v - twinWave(i / s.N, n * s.dt, alphaOf(20, 0.008))))));
  expect(m).toBeLessThan(0.03);
});
test('matched load: little energy left after the pulse has passed', () => {
  const f = simulate(0.1, 1e-5, { T: 12e-9 }).frames.at(-1)!; expect(Math.max(...[...f].map(Math.abs))).toBeLessThan(0.02);
});
test('monod conserves yield', () => { const m = monod(); expect(m.X.at(-1)! - m.X[0]!).toBeCloseTo(0.48 * (m.S[0]! - m.S.at(-1)!), 3); });
test('filter beats the raw signal', () => {
  const r = rng(5), f = kalman(); let a = 0, b = 0;
  for (let i = 0; i < 900; i++) { const t = i / 60, y = Math.sin(t), z = y + 0.25 * r(); const e = f(z, 1 / 60); if (i > 60) { a += (e - y) ** 2; b += (z - y) ** 2; } }
  expect(a).toBeLessThan(b * 0.4);
});
