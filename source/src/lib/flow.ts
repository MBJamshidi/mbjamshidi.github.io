/** One picture for every system: noisy readings, a fitted model, and a band that widens into the future.
 *  Curves are drawn from simple formulas for illustration. They are not results. */
export interface Domain {
  id: string;
  name: string;
  sys: string;
  obs: string;
  mod: string;
  unc: string;
  dec: string;
  f: (t: number) => number;
}

/** Small seeded generator, so the dots are the same on every visit. */
const g = (n: number) => {
  let s = n * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280 - 0.5;
};

export const DOMAINS: Domain[] = [
  {
    id: 'brain',
    name: 'Brain',
    sys: 'Neural tissue',
    obs: 'Voltage at the scalp',
    mod: 'Neural network dynamics',
    unc: 'Which source explains it?',
    dec: 'Researcher picks the next recording',
    f: (t) => 0.5 + 0.3 * Math.sin(t * 26) * Math.exp(-(((t - 0.45) / 0.3) ** 2)) + 0.07 * Math.sin(t * 61),
  },
  {
    id: 'tumour',
    name: 'Tumour',
    sys: 'Tissue and drug carrier',
    obs: 'Uptake over time',
    mod: 'Transport and binding',
    unc: 'How long does it stay?',
    dec: 'Scientist plans the next experiment',
    f: (t) => 0.12 + 1.9 * (Math.exp(-t * 1.9) - Math.exp(-t * 9)) * 0.62,
  },
  {
    id: 'grid',
    name: 'Smart grid',
    sys: 'Solar, wind, storage, homes',
    obs: 'Power and temperature',
    mod: 'Power balance',
    unc: 'How much sun tomorrow?',
    dec: 'Operator approves the schedule',
    f: (t) => 0.36 + 0.2 * Math.sin(t * 6.3 - 1.6) + 0.17 * Math.exp(-(((t - 0.78) / 0.09) ** 2)),
  },
  {
    id: 'arm',
    name: 'Robot',
    sys: 'Arm, gripper, workpiece',
    obs: 'Joint current and position',
    mod: 'Rigid-body motion',
    unc: 'Is the joint wearing?',
    dec: 'Technician books the service',
    f: (t) => 0.5 + 0.28 * Math.tanh(Math.sin(t * 12.6) * 3) * (1 - 0.35 * t),
  },
  {
    id: 'offshore',
    name: 'Offshore',
    sys: 'Concrete shaft in waves',
    obs: 'Strain in the steel',
    mod: 'Structural response',
    unc: 'How much life is left?',
    dec: 'Engineer orders an inspection',
    f: (t) => 0.45 + 0.17 * Math.sin(t * 24) + 0.09 * Math.sin(t * 9.5 + 1) + 0.12 * t,
  },
  {
    id: 'cell',
    name: 'Biological digital twins',
    sys: 'Living cell and membrane',
    obs: 'Molecular sensor readings',
    mod: 'Membrane transport and mass balance',
    unc: 'What can we infer inside the cell?',
    dec: 'Researcher chooses the next measurement',
    f: (t) => 0.16 + 0.58 * (1 - Math.exp(-t * 4.2)) + 0.05 * Math.sin(t * 14),
  },
];
export const W = 200,
  H = 110;

export function curves(i: number) {
  const d = DOMAINS[i]!,
    r = g(i + 3),
    X = (t: number) => (6 + t * (W - 12)).toFixed(1),
    Y = (v: number) => (H - 10 - v * (H - 22)).toFixed(1),
    P = [...Array(61)].map((_, k) => k / 60),
    line = (f: (t: number) => number, a: number[] = P) => a.map((t, k) => (k ? 'L' : 'M') + X(t) + ' ' + Y(f(t))).join('');
  const dots = [...Array(17)].map((_, k) => {
      const t = 0.02 + k * 0.06;
      return [X(t), Y(d.f(t) + r() * 0.13)];
    }),
    now = 0.55,
    w = (t: number) => 0.025 + (t > now ? 0.36 * (t - now) : 0);
  return {
    dots,
    fit: line(d.f),
    past: line(
      d.f,
      P.filter((t) => t <= now),
    ),
    next: line(
      d.f,
      P.filter((t) => t >= now),
    ),
    band:
      line((t) => d.f(t) + w(t)) +
      [...P]
        .reverse()
        .map((t) => 'L' + X(t) + ' ' + Y(d.f(t) - w(t)))
        .join('') +
      'Z',
    now: X(now),
  };
}
