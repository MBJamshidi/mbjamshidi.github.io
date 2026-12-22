import { expect, test } from 'vitest';
import { makeModel } from '../../src/lib/bridge-model';
import { lineModel } from '../../src/lib/line-model';

test.each([0, 10, 25, 40])('the bridge twin finds %i%% damage from its sensors alone', (loss) => {
  const m = makeModel();
  m.loss = loss;
  for (let i = 0; i < 600; i++) m.step(1 / 60);
  expect(Math.abs(1 / m.c / m.k() - 1)).toBeLessThan(0.05);
});

test('with motion off the bridge twin settles at once', () => {
  const m = makeModel();
  m.loss = 30;
  m.settle();
  expect(1 / m.c).toBeCloseTo(0.7, 2);
});

// Uneven splits also distort the pulse slightly, so the readings are close but not identical.
test('three causes of the same loss look alike to the line twin, within 0.05 Np/m', () => {
  const m = lineModel();
  const seen = [[40, 0], [20, 0.008], [0, 0.016]].map(([R, G]) => {
    m.R = R!;
    m.G = G!;
    m.rebuild();
    m.settle();
    return m.alpha;
  });
  expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(0.05);
});
