import { lineModel } from '../lib/line-model';
import { twinWave } from '../lib/physics/line';
import { $, $$, emit, loop, must, say } from './dom';

/** The transmission line controls and its two charts. */
export function lineDemo(): void {
  if (!$('#r')) return;
  const m = (window.__line = lineModel());
  const r = must<HTMLInputElement>('#r');
  const g = must<HTMLInputElement>('#g');
  const time = must<HTMLInputElement>('#time');
  const splits = $$<HTMLButtonElement>('[data-split]');
  const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const playing = () => window.__motion.hero;
  const poke = () => emit('poke', 'hero');

  const traces = () => {
    const s = m.sim;
    const last = s.frames.length - 1;
    const line = (f: (frame: Float32Array, i: number) => number) =>
      s.frames
        .map((q, i) => (i % 6 ? '' : `${((i / last) * 560).toFixed(1)},${(196 - f(q, i) * 176).toFixed(1)}`))
        .filter(Boolean)
        .join(' ');
    must('#tr-n').setAttribute(
      'points',
      line((q) => q[0]!),
    );
    must('#tr-f').setAttribute(
      'points',
      line((q) => q[s.N]!),
    );
    must('#tr-p').setAttribute(
      'points',
      line((_, i) => twinWave(1, i * s.dt, m.alpha)),
    );
  };

  // Voltage by position (across) and time (up).
  const map = () => {
    const c = must<HTMLCanvasElement>('#map');
    const s = m.sim;
    const w = (c.width = 480);
    const h = (c.height = 240);
    const ctx = c.getContext('2d')!;
    const im = ctx.createImageData(w, h);
    const rgb = (k: string) => [1, 3, 5].map((i) => parseInt(css(k).slice(i, i + 2), 16));
    const a = rgb('--map0');
    const b = rgb('--map1');
    for (let j = 0; j < h; j++) {
      const f = s.frames[Math.round(((h - 1 - j) / (h - 1)) * (s.frames.length - 1))]!;
      for (let i = 0; i < w; i++) {
        const v = Math.min(1, Math.abs(f[Math.round((i / (w - 1)) * s.N)]!));
        const o = (j * w + i) * 4;
        for (let k = 0; k < 3; k++) im.data[o + k] = a[k]! + (b[k]! - a[k]!) * v;
        im.data[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
  };

  const cursor = () => {
    const x = String(m.frac * 560);
    must('#cur').setAttribute('x1', x);
    must('#cur').setAttribute('x2', x);
    must('#mapcur').style.bottom = m.frac * 100 + '%';
    time.value = String(Math.round(m.frac * 1000));
    time.style.setProperty('--f', String(m.frac));
    const ns = (m.time() * 1e9).toFixed(1);
    must('#t-out').textContent = ns + ' ns';
    time.setAttribute('aria-valuetext', ns + ' nanoseconds');
  };

  const values = () => {
    must('#v-true').textContent = m.truth().toFixed(2);
    must('#v-est').textContent = m.alpha.toFixed(2);
    must('#v-gap').textContent = Math.round((1 - Math.exp(-m.truth())) * 100) + '%';
  };

  const set = () => {
    m.R = +r.value;
    m.G = +g.value / 1000;
    m.rebuild();
    m.n = 0;
    if (!playing()) m.settle();
    must('#r-out').textContent = r.value + ' Ω/m';
    must('#g-out').textContent = (+g.value).toFixed(1) + ' mS/m';
    for (const i of [r, g]) i.style.setProperty('--f', String(+i.value / +i.max));
    values();
    traces();
    map();
    for (const b of splits) {
      const [R, G] = b.dataset.split!.split(',').map(Number) as [number, number];
      b.setAttribute('aria-pressed', String(Math.abs(R - m.R) < 0.6 && Math.abs(G - m.G) < 3e-4));
    }
    poke();
  };

  m.onReading = () => {
    values();
    traces();
  };
  r.oninput = g.oninput = set;
  for (const b of splits) {
    b.onclick = () => {
      const [R, G] = b.dataset.split!.split(',').map(Number) as [number, number];
      r.value = String(R);
      g.value = String(G * 1000);
      set();
      say(`${b.textContent}. Total loss ${m.truth().toFixed(2)} nepers per metre.`);
    };
  }
  time.oninput = () => {
    m.frac = +time.value / 1000;
    if (playing()) must('[data-motion=hero]').click();
    cursor();
    poke();
  };
  set();
  cursor();
  addEventListener('themechange', map);
  loop(
    must('#hero'),
    (dt) => {
      if (!playing()) return;
      m.step(dt);
      cursor();
    },
    '600px 0px',
  );
}
