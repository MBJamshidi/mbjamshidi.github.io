/** Scalar constant-velocity Kalman filter. Returns a function that takes a reading and a time step. */
export function kalman(q = 0.6, r = 0.02): (z: number, dt: number) => number {
  let x = 0;
  let v = 0;
  let a = 1;
  let b = 0;
  let c = 0;
  let d = 1;
  return (z, dt) => {
    x += v * dt;
    [a, b, c, d] = [a + dt * (b + c) + dt * dt * d + q * dt ** 3, b + dt * d + q * dt * dt, c + dt * d + q * dt * dt, d + q * dt];
    const s = a + r;
    const k1 = a / s;
    const k2 = c / s;
    const e = z - x;
    x += k1 * e;
    v += k2 * e;
    [a, b, c, d] = [a - k1 * a, b - k1 * b, c - k2 * a, d - k2 * b];
    return x;
  };
}
