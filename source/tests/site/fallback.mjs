// Reduced motion, data saver, no JavaScript, and pages opened straight from a folder.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIST, KINDS, ok, ROUTES, run, setRange } from './lib.mjs';

await run('fallback', async ({ open, near, browser }) => {
  for (const r of ['/', '/twins/bridge/', '/twins/transmission-line/']) {
    const p = await open(r, { reducedMotion: 'reduce' });
    await near(p);
    const t = () => p.evaluate(() => window.__stages.hero.t);
    const a = await t();
    await p.waitForTimeout(800);
    ok(`Reduced motion: ${r} is still and offers Play`, a === (await t()) && /^Play/.test(await p.getAttribute('[data-motion=hero]', 'aria-label')));
    if (r !== '/twins/transmission-line/') {
      await setRange(p, '#damage', 25);
      ok(`Reduced motion: ${r} slider still gives an answer`, Math.abs(parseFloat(await p.textContent('#v-est')) - 75) < 1, await p.textContent('#v-est'));
    }
    await p.context().close();
  }
  let p = await open('/', { init: () => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }) });
  await p.evaluate(() => document.querySelector('#bridge').scrollIntoView());
  await p.waitForTimeout(700);
  const waited = (await p.isVisible('#run3d')) && !(await p.evaluate(() => window.__loaded));
  await p.click('#run3d');
  await p.waitForSelector('#bridge .drawn', { timeout: 40000 });
  ok('Data saver: 3D waits for a click, then loads', waited);

  const bad = [];
  for (const r of KINDS) for (const width of [1440, 390]) {
    p = await open(r, { javaScriptEnabled: false, viewport: { width, height: 844 } });
    const dead = await p.$$eval('button,select,input', (l) => l.filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => e.id || e.className));
    const fit = await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    if (!(await p.isVisible('h1')) || !(await p.isVisible(width >= 1280 ? '.pr-nav a' : '#nav a')) || dead.length || !fit) bad.push(`${r} ${width} ${dead} fit:${fit}`);
    await p.context().close();
  }
  ok('No JavaScript: pages read, menus work, no dead controls', !bad.length, bad.join('; '));
  p = await open('/publications/', { javaScriptEnabled: false });
  await p.click('#pubs summary >> nth=0');
  ok('No JavaScript: all papers, BibTeX and the .bib link are there', (await p.$$('#pubs > li')).length === 75 && (await p.isVisible('#pubs pre >> nth=0')) && (await p.isVisible('a[href$="publications.bib"]')));

  // Offline: files opened from disk. Folder links need a server, so only each page itself is checked here.
  const errs = [];
  const root = pathToFileURL(DIST).href;
  for (const r of ROUTES) {
    const c = await browser.newContext({ offline: true });
    const q = await c.newPage();
    q.on('pageerror', (e) => errs.push(r + e.message));
    q.on('requestfailed', (x) => errs.push(r + ' ' + path.basename(x.url())));
    await q.goto(root + r + 'index.html');
    if (!(await q.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Carlito') && document.documentElement.classList.contains('js')))) errs.push(r + ' not styled');
    await c.close();
  }
  ok('Offline from a folder: every page has its styles, pictures and scripts', !errs.length, errs.join('; ') || ROUTES.length + ' pages');
});
