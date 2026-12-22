// The house style: Calibri (or Carlito) everywhere, a pure white page by default, labels inside their pictures.
import { ROUTES, ok, run } from './lib.mjs';

await run('look', async ({ open }) => {
  const pages = [...ROUTES, '/missing/page/'];
  const fonts = [], white = [], pins = [];
  let texts = 0;
  for (const r of pages) {
    // A first visit on a device that prefers dark must still be white.
    const p = await open(r, { colorScheme: 'dark', reducedMotion: 'reduce' });
    const m = await p.evaluate(() => {
      const odd = new Set();
      let n = 0;
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t; (t = w.nextNode()); ) {
        const e = t.parentElement;
        if (!t.textContent.trim() || e.closest('.katex,script,style')) continue;
        n++;
        if (!/^Calibri, Carlito\b/.test(getComputedStyle(e).fontFamily)) odd.add(e.tagName + ' ' + t.textContent.trim().slice(0, 20));
      }
      for (const e of document.querySelectorAll('button,input,select')) if (!/^Calibri, Carlito\b/.test(getComputedStyle(e).fontFamily)) odd.add(e.tagName + '#' + e.id);
      // Every large surface, in case one is tinted.
      const tint = [...document.querySelectorAll('html,body,main,header,footer,section,article,.tw,.shot,.fig,.console,.plotbox,.repo,.band,.lost,.hx')]
        .filter((e) => { const c = getComputedStyle(e); return !['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)'].includes(c.backgroundColor) && !/0\.\d+\)$/.test(c.backgroundColor) || c.backgroundImage !== 'none'; })
        .map((e) => e.className || e.tagName);
      return { n, odd: [...odd], tint, theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor };
    });
    texts += m.n;
    if (m.odd.length) fonts.push(r + ' ' + m.odd.slice(0, 5));
    if (m.theme !== 'light' || m.bg !== 'rgb(255, 255, 255)' || m.tint.length) white.push(r + ' ' + JSON.stringify([m.theme, m.bg, m.tint]));
    for (const width of [320, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(150);
      const out = await p.evaluate(() => [...document.querySelectorAll('.pin')].filter((e) => e.offsetParent).filter((e) => { const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return a.left < b.left + 2 || a.right > b.right - 2 || [...e.parentElement.querySelectorAll('.pin')].some((o) => { const c = o.getBoundingClientRect(); return o !== e && c.width && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; }); }).map((e) => e.textContent.trim()));
      if (out.length) pins.push(`${r} ${width}: ${out}`);
    }
    await p.context().close();
  }
  ok(`Calibri, then Carlito, on every piece of text except equations`, !fonts.length, fonts.join('; ') || `${texts} pieces, ${pages.length} pages`);
  ok('Pure white on a first visit, also on a device set to dark', !white.length, white.join('; ') || pages.length + ' pages');
  ok('Labels stay inside their pictures and off each other', !pins.length, pins.join('; '));
  const p = await open('/');
  ok('The dark theme is only a choice', await p.evaluate(() => !localStorage.length) && (await p.click('#theme'), await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
});
