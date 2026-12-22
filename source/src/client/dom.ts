export const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document): T | null => root.querySelector<T>(q);
export const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document): T[] => [...root.querySelectorAll<T>(q)];

/** For elements the page template guarantees. */
export const must = <T extends Element = HTMLElement>(q: string, root: ParentNode = document): T => {
  const el = root.querySelector<T>(q);
  if (!el) throw new Error(`Missing element ${q}`);
  return el;
};

/** Announce a change to screen readers. */
export const say = (text: string): void => {
  const el = $('#say');
  if (el) el.textContent = text;
};

export const emit = (name: string, detail?: unknown): void => {
  dispatchEvent(new CustomEvent(name, { detail }));
};

export const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const readParams = (): URLSearchParams => new URLSearchParams(window.__search ?? location.search);

/** Keep filters in the address so a filtered view can be shared. Local files may refuse this, which is harmless. */
export const writeParams = (values: Record<string, string>): void => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v) p.set(k, v);
  const q = p.toString();
  try {
    history.replaceState(null, '', (q ? `?${q}` : location.pathname) + location.hash);
  } catch {
    /* not available here */
  }
};

/** Call `step` with the seconds since the last frame, only while the element is on screen and the tab is visible. */
export const loop = (watch: Element, step: (dt: number) => void, rootMargin = '0px'): void => {
  let last = 0;
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0]!.isIntersecting), { rootMargin }).observe(watch);
  const run = (t: number) => {
    requestAnimationFrame(run);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (visible && !document.hidden) step(dt);
  };
  requestAnimationFrame(run);
};
