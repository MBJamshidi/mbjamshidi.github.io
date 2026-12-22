import { $, $$, emit } from './dom';

/** Fetch the 3D code. It never loads before it is needed. */
export function loadScene(): void {
  const src = document.documentElement.dataset.scene;
  if (window.__loaded || !src) return;
  window.__loaded = true;
  const s = document.createElement('script');
  s.src = src;
  document.body.append(s);
}

/** "Run live" buttons on still pictures. Only one scene runs at a time. */
export function liveButtons(): void {
  const all = $$<HTMLButtonElement>('[data-live]');
  for (const b of all) {
    b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      const id = b.dataset.live!;
      for (const o of all) {
        const mine = o === b && on;
        if (o.getAttribute('aria-pressed') === 'true' && !mine) emit('live', { id: o.dataset.live, on: false });
        o.setAttribute('aria-pressed', String(mine));
        o.querySelector('span')!.textContent = mine ? 'Stop' : 'Run live';
        o.closest('.fig')!.classList.toggle('live', mine);
      }
      if (!on) return;
      if (window.__stages) emit('live', { id, on });
      else {
        window.__want = [id];
        loadScene();
      }
    };
  }
  addEventListener('nogl', () => all.forEach((b) => (b.hidden = true)));
}

/** The main 3D figure loads when the visitor gets close. With data saver on, it waits for a click. */
export function mainScene(): void {
  const target = $('[data-near]');
  const button = $<HTMLButtonElement>('#run3d');
  if (!target) return;
  if (navigator.connection?.saveData && button) {
    button.hidden = false;
    button.onclick = () => {
      button.hidden = true;
      loadScene();
    };
  } else {
    new IntersectionObserver(
      (e, o) => {
        if (!e[0]!.isIntersecting) return;
        o.disconnect();
        // Give the first paint priority when the figure is already on screen.
        if (document.readyState === 'complete') setTimeout(loadScene, 30);
        else addEventListener('load', () => setTimeout(loadScene, 30));
      },
      { rootMargin: '500px 0px' },
    ).observe(target);
  }
}
