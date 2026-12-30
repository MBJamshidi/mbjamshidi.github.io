// Widths from 320 to 1920 pixels, plus 200% and 400% zoom, which a browser treats as a half or quarter width window.
import { KINDS, ok, run } from './lib.mjs';

await run('layout', async ({ open }) => {
  const sizes = [[320, 800, ''], [360, 780, ''], [390, 844, ''], [768, 1024, ''], [1024, 768, ''], [1440, 900, ''], [1920, 1080, ''], [720, 450, '200% zoom of 1440'], [640, 360, '200% zoom of 1280'], [320, 256, '400% zoom of 1280']];
  for (const [width, height, zoom] of sizes) {
    const bad = [];
    for (const r of KINDS) {
      const p = await open(r, { viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: zoom ? 2 : 1 });
      await p.waitForTimeout(120);
      const m = await p.evaluate(() => {
        const shown = (e) => e.offsetParent && getComputedStyle(e).visibility === 'visible' && !e.closest('[hidden]');
        const cw = document.documentElement.clientWidth;
        const small = [...document.querySelectorAll('button,input,select,summary,.links a,nav a,footer a,.btn,.chip')].filter((e) => shown(e) && e.getBoundingClientRect().height < (e.closest('.pr-content') ? 24 : 43.5)); // the rail is a dense desktop menu
        const cut = [...document.querySelectorAll('h1,h2,h3,h4,p,dt,dd,label,.btn,.chip,.st,summary')].filter((e) => shown(e) && !e.closest('.vh,.hx .eco,pre') && !e.classList.contains('vh') && (e.getBoundingClientRect().right > cw + 1 || e.getBoundingClientRect().left < -1));
        return { over: document.documentElement.scrollWidth - cw, small: small.map((e) => e.id || e.textContent.trim().slice(0, 24)), cut: cut.map((e) => e.textContent.trim().slice(0, 30)) };
      });
      if (m.over > 0 || m.small.length || m.cut.length) bad.push(`${r} ${JSON.stringify(m)}`);
      await p.context().close();
    }
    ok(`${width}x${height}${zoom && ` (${zoom})`}: no sideways scroll, nothing cut off, targets at least 44 px, 24 px in the rail`, !bad.length, bad.join('; ') || KINDS.length + ' pages');
  }
});
