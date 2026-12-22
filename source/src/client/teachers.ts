import data from '../data/teachers.json';
import { $, $$, must } from './dom';

const W = 640;
const H = 300;

/** Three sliders reshape a fitted curve. The fits were worked out in advance on a 5 x 5 x 5 grid. */
export function teachers(): void {
  const form = $('#teach');
  if (!form) return;
  const inputs = $$<HTMLInputElement>('input', form);
  const n = data.levels.length;
  const X = (t: number) => 8 + t * (W - 16);
  const Y = (y: number) => H / 2 - y * (H / 2.9);
  const draw = () => {
    const v = inputs.map((i) => +i.value / 100);
    const cell = v.map((q) => {
      const a = Math.min(n - 2, Math.floor(q * (n - 1)));
      return [a, q * (n - 1) - a] as const;
    });
    const y = Array<number>(data.n).fill(0);
    for (let c = 0; c < 8; c++) {
      let w = 1;
      let id = 0;
      cell.forEach(([a, f], d) => {
        const b = (c >> d) & 1;
        w *= b ? f : 1 - f;
        id = id * n + a + b;
      });
      if (w) data.curves[id]!.forEach((q, i) => (y[i]! += (w * q) / 100));
    }
    const path = y.map((q, i) => (i ? 'L' : 'M') + X(i / (data.n - 1)).toFixed(1) + ' ' + Y(q).toFixed(1)).join('');
    must('#fit').setAttribute('d', path);
    must<SVGElement>('#zone').style.opacity = String(0.12 + 0.88 * v[2]!);
    const err = Math.sqrt(y.reduce((s, q, i) => s + (q - data.truth[i]! / 100) ** 2, 0) / data.n);
    must('#t-err').textContent = err.toFixed(2);
  };
  const mark = (k: string, on: boolean) => $$('.term-' + k).forEach((x) => x.classList.toggle('hot', on));
  for (const i of inputs) {
    const k = i.dataset.t!;
    const paint = () => {
      must('output', i.closest('label')!).textContent = i.value;
      i.style.setProperty('--f', String(+i.value / 100));
    };
    i.oninput = () => {
      paint();
      mark(k, true);
      draw();
    };
    i.onfocus = i.onpointerenter = () => mark(k, true);
    i.onblur = i.onpointerleave = () => mark(k, false);
    paint();
  }
  for (const b of $$<HTMLButtonElement>('[data-preset]')) {
    b.onclick = () => {
      b.dataset.preset!.split(',').forEach((v, i) => {
        inputs[i]!.value = v;
        inputs[i]!.dispatchEvent(new Event('input'));
      });
      $$('.hot').forEach((x) => x.classList.remove('hot'));
    };
  }
  draw();
}
