import { makeModel } from '../lib/bridge-model';
import { $, emit, loop, must, say } from './dom';

const POINTS = 120;

/** The bridge controls. They run with or without the 3D view. */
export function bridgeDemo(): void {
  const slider = $<HTMLInputElement>('#damage');
  if (!slider) return;
  const m = (window.__bridge = makeModel());
  const truth = Array<number>(POINTS).fill(100);
  const guess = Array<number>(POINTS).fill(100);
  const chart = must<SVGElement>('#hist');
  const points = (values: number[]) =>
    values.map((v, i) => `${((i / (POINTS - 1)) * 300).toFixed(1)},${(92 - ((v - 50) / 60) * 92).toFixed(1)}`).join(' ');
  const show = () => {
    must('#v-true').textContent = Math.round(m.k() * 100) + '%';
    must('#v-est').textContent = (100 / m.c).toFixed(1) + '%';
    must('#v-gap').textContent = m.gapS.toFixed(1) + ' mm';
    must('.ln-m', chart).setAttribute('points', points(truth));
    must('.ln-t', chart).setAttribute('points', points(guess));
  };
  let calm = 0;
  let saidAt = -1;
  m.gapS = m.gap();
  m.onIterate = () => {
    truth.shift();
    truth.push(m.k() * 100);
    guess.shift();
    guess.push(100 / m.c);
    m.gapS += (m.gap() - m.gapS) * 0.35;
    show();
    calm = Math.abs(1 / m.c / m.k() - 1) < 0.02 ? calm + 1 : 0;
    if (calm === 12 && saidAt !== m.loss) {
      if (saidAt !== -1 || m.loss) say(`Twin estimate settled at ${Math.round(100 / m.c)} percent of original stiffness.`);
      saidAt = m.loss;
    }
  };
  slider.oninput = () => {
    m.loss = +slider.value;
    must('#dmg-out').textContent = m.loss + '%';
    slider.setAttribute('aria-valuetext', m.loss + ' percent stiffness loss');
    slider.style.setProperty('--f', String(m.loss / 40));
    m.sample(true);
    m.gapS = m.gap();
    if (!window.__motion.hero) {
      m.settle();
      truth.fill(m.k() * 100);
      guess.fill(100 / m.c);
      m.gapS = m.gap();
      emit('poke', 'hero');
    }
    show();
  };
  // A browser may restore the slider position on reload, so read it once now.
  slider.dispatchEvent(new Event('input'));
  loop(must('#bridge'), (dt) => window.__motion.hero && m.step(dt));
}
