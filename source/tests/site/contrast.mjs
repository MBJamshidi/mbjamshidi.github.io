// Measures real pixels behind text. axe cannot judge text over pictures and gradients, so this photographs each
// text block without its text and compares the text colour with the worst background nearby.
// Labels in the method diagrams carry their own halo in the page colour, which this cannot see, so they are left out.
import { KINDS, ok, run } from './lib.mjs';

const part = process.argv[2];
await run('contrast-' + (part ?? 'all'), async ({ open, near, browser }) => {
  const tool = await (await browser.newContext()).newPage();
  for (const theme of part ? [part] : ['dark', 'light']) for (const width of [1440, 390]) {
    let low = 99;
    let n = 0;
    const bad = [];
    for (const r of KINDS) {
      const p = await open(r, { theme, viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      if (await p.$('[data-near]')) await near(p);
      await p.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); scrollTo(0, 0); });
      await p.waitForTimeout(400); // the phone menu fades out after loading
      const items = await p.evaluate(() => {
        const out = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t; (t = w.nextNode()); ) {
          const e = t.parentElement;
          if (!t.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.vh,script,style,noscript,.katex-mathml,.skip,.method-label') || e.disabled) continue;
          const range = document.createRange();
          range.selectNodeContents(t);
          const b = range.getBoundingClientRect();
          const c = getComputedStyle(e);
          if (b.width < 3 || b.height < 3) continue;
          out.push({ x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height, color: e instanceof SVGElement ? c.fill : c.color, big: e instanceof SVGElement ? false : parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700), text: t.textContent.trim().slice(0, 30) });
        }
        return out;
      });
      await p.addStyleTag({ content: '*:not(canvas):not(img){color:transparent!important;caret-color:transparent!important;text-decoration-color:transparent!important;-webkit-text-fill-color:transparent!important}svg text{fill:transparent!important}.key li::before,.pin::before,.tag3d::before,.st::before,.live-b::before{visibility:hidden}' });
      const png = (await p.screenshot({ fullPage: true })).toString('base64');
      const res = await tool.evaluate(async ({ png, items }) => {
        const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
        const cv = new OffscreenCanvas(im.width, im.height);
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0);
        const lum = (c) => { const [r, gg, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
        const probe = new OffscreenCanvas(1, 1).getContext('2d');
        return items.map((i) => {
          probe.clearRect(0, 0, 1, 1);
          probe.fillStyle = i.color;
          probe.fillRect(0, 0, 1, 1);
          const L = lum([...probe.getImageData(0, 0, 1, 1).data].slice(0, 3));
          const x = Math.max(0, Math.floor(i.x)), y = Math.max(0, Math.floor(i.y));
          const w = Math.min(im.width - x, Math.ceil(i.w)), h = Math.min(im.height - y, Math.ceil(i.h));
          if (w < 1 || h < 1) return { ...i, ratio: 99 };
          const d = g.getImageData(x, y, w, h).data;
          const r = [];
          for (let k = 0; k < d.length; k += 4 * 3) { const B = lum([d[k], d[k + 1], d[k + 2]]); r.push((Math.max(L, B) + 0.05) / (Math.min(L, B) + 0.05)); }
          r.sort((a, b) => a - b);
          return { ...i, ratio: r[Math.floor(r.length * 0.02)] };
        });
      }, { png, items });
      for (const i of res) { n++; low = Math.min(low, i.ratio); if (i.ratio < (i.big ? 3 : 4.5)) bad.push(`${r} "${i.text}" ${i.ratio.toFixed(2)}`); }
      await p.context().close();
    }
    ok(`${theme} ${width}: ${n} pieces of text, lowest ${low.toFixed(2)}:1`, n > 500 && !bad.length, bad.slice(0, 12).join('; '));
  }
});
