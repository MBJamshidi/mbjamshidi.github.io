/** A point load: position `a` as a fraction of the span, and relative weight `P`. */
export interface Load {
  a: number;
  P: number;
}

/** Deflection at x of a simply supported beam (unit stiffness) under a unit load at a. */
export function phi(x: number, a: number, L = 1): number {
  const b = L - a;
  return x <= a ? (b * x * (L * L - b * b - x * x)) / (6 * L) : (a * (L - x) * (L * L - a * a - (L - x) ** 2)) / (6 * L);
}

/** Deflection for unit compliance under several loads, by superposition. */
export const unitDeflection = (x: number, loads: Load[]): number =>
  loads.reduce((sum, l) => (l.a > 0 && l.a < 1 ? sum + l.P * phi(x, l.a) : sum), 0);

/** One normalised gradient step on compliance c = 1/EI. */
export function updateCompliance(c: number, sensors: number[], measured: number[], loads: Load[], rate = 0.15): number {
  let grad = 0;
  let norm = 0;
  sensors.forEach((x, i) => {
    const u = unitDeflection(x, loads);
    grad += (c * u - measured[i]!) * u;
    norm += u * u;
  });
  return norm > 1e-12 ? c - (rate * grad) / norm : c;
}

/** Illustrative real-world scale: 120 m span, 400 kN truck, EI = 4e11 N m². */
export const TO_MM = ((4e5 * 120 ** 3) / 4e11) * 1000;
