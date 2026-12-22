import { Stage, start, perf } from './stage.js';
export const $ = (q) => document.querySelector(q);
// Stages are made one at a time, when somebody reaches or starts them.
export function boot(defs, first) {
  const by = {},
    make = (id) => {
      const d = defs.find((x) => x[0] === id),
        c = d && document.getElementById('c-' + id);
      if (!c || by[id]) return;
      const s = (by[id] = new Stage(c, d[1](), d[2]));
      s.paused = !(window.__motion[id] ?? true);
    };
  window.__stages = by;
  window.__perf = perf;
  if (!start(() => first.forEach(make))) {
    dispatchEvent(new Event('nogl'));
    return by;
  }
  addEventListener('live', (e) => {
    const { id, on } = e.detail;
    if (on) {
      make(id);
      by[id].paused = false;
      by[id].once = 2;
    } else if (by[id]) by[id].paused = true;
  });
  addEventListener('motion', (e) => {
    const s = by[e.detail.id];
    if (s) {
      s.paused = !e.detail.on;
      s.once = 1;
    }
  });
  addEventListener('poke', (e) => by[e.detail]?.poke());
  return by;
}
