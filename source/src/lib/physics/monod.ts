/** Batch growth with Monod kinetics. Illustrative constants, not fitted to data. */
export function monod({ mu = 0.62, Ks = 0.9, Y = 0.48, X0 = 0.12, S0 = 9, T = 14, n = 140 } = {}) {
  const dt = T / n / 20;
  const X = [X0];
  const S = [S0];
  let x = X0;
  let s = S0;
  for (let i = 1; i <= n; i++) {
    for (let k = 0; k < 20; k++) {
      const growth = ((mu * s) / (Ks + s)) * x;
      x += growth * dt;
      s = Math.max(0, s - (growth / Y) * dt);
    }
    X.push(x);
    S.push(s);
  }
  return { X, S, T, n };
}
