import { DOMAINS, curves } from '../lib/flow';
import { $$, must, say } from './dom';

/** The five-step strip: pick a system and the picture, curves and words change together. */
export function flowStrip(): void {
  const tabs = $$<HTMLButtonElement>('[data-flow]');
  const show = (i: number) => {
    const d = DOMAINS[i]!;
    const c = curves(i);
    tabs.forEach((t, j) => t.setAttribute('aria-pressed', String(j === i)));
    for (const k of ['sys', 'obs', 'mod', 'unc', 'dec'] as const) must('#f-' + k).textContent = d[k];
    $$('#flow .thumb').forEach((im) => (im.hidden = im.dataset.id !== d.id));
    $$('.f-dots').forEach((e) => (e.innerHTML = c.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')));
    for (const k of ['fit', 'band', 'past', 'next'] as const) must('.f-' + k).setAttribute('d', c[k]);
    return d;
  };
  tabs.forEach(
    (t, i) =>
      (t.onclick = () => {
        const d = show(i);
        say(`${d.name}: ${d.obs}, then ${d.mod}, then ${d.dec}.`);
      }),
  );
}
