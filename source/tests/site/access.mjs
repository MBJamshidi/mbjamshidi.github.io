// Automated accessibility rules on every kind of page, both themes, desktop and phone.
import fs from 'node:fs';
import { KINDS, ok, ROUTES, run } from './lib.mjs';

const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const part = process.argv[2];
await run('access-' + (part ?? 'all'), async ({ open, near }) => {
  const review = new Map();
  for (const theme of part ? [part] : ['dark', 'light']) {
    for (const width of [1440, 390]) {
      const routes = width === 1440 ? [...ROUTES, '/missing/page/'] : KINDS;
      for (const r of routes) {
        const p = await open(r, { theme, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
        if (await p.$('[data-near]')) await near(p);
        if (r === '/publications/') await p.evaluate(() => document.querySelectorAll('details').forEach((d, i) => (d.open = i < 3)));
        await p.evaluate(axe);
        const res = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
        for (const i of res.incomplete) review.set(i.id, (review.get(i.id) ?? 0) + i.nodes.length);
        ok(`${r} ${theme} ${width}`, !res.violations.length, res.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).join(' ; ')}`).join(' || ') || `${res.passes.length} rules passed`);
        await p.context().close();
      }
    }
  }
  console.log('Left for a person to judge:', [...review].map(([k, n]) => `${k} x${n}`).join(', ') || 'nothing');
});
