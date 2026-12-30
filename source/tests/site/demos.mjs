// The working demonstrations, the live scenes, the theme and the pause buttons.
import { ok, run, setRange } from './lib.mjs';

const part = process.argv[2];
await run('demos-' + (part ?? 'all'), async ({ open, near }) => {
  const settles = async (p, v) => {
    await setRange(p, '#damage', v);
    await p.waitForFunction((v) => Math.abs(parseFloat(document.querySelector('#v-est').textContent) - (100 - v)) < 2, v, { timeout: 20000 }).catch(() => {});
    const e = await p.textContent('#v-est');
    return [Math.abs(parseFloat(e) - (100 - v)) < 2, `true ${100 - v}%, estimate ${e}`];
  };
  if (!part || part === 'bridge') {
    for (const r of ['/', '/twins/bridge/']) {
      const p = await open(r);
      await near(p);
      for (const v of [32, 0, 40]) ok(`${r}: twin finds ${v}% damage`, ...(await settles(p, v)));
      const t = () => p.evaluate(() => window.__stages.hero.t);
      await p.click('[data-motion=hero]');
      await p.waitForTimeout(600);
      const a = await t();
      await p.waitForTimeout(700);
      const still = a === (await t());
      await p.click('[data-motion=hero]');
      await p.waitForFunction((a) => window.__stages.hero.t > a, a, { timeout: 15000 });
      ok(`${r}: pause and play`, still);
      ok(`${r}: no errors`, !p.errors.length, p.errors.join());
      await p.context().close();
    }
    const p = await open('/');
    await p.click('#theme');
    await p.click('.pr-nav >> text=About');
    ok('Theme choice follows to other pages', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark' && (await p.getAttribute('#theme', 'aria-label')) === 'Switch to light theme');
    await p.reload();
    ok('Theme choice survives a reload', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  }
  if (!part || part === 'rest') {
    let p = await open('/');
    ok('3D code is not fetched before it is needed', !(await p.evaluate(() => window.__loaded)));
    const err = {};
    for (const v of ['100,0,0', '75,75,0', '75,75,100']) { await p.click(`[data-preset="${v}"]`); err[v] = +(await p.textContent('#t-err')); }
    const e = Object.values(err);
    ok('Three teachers: each one lowers the error', e[0] > e[1] && e[1] > e[2], JSON.stringify(err));
    for (const i of [1, 2, 3, 4, 0]) await p.click(`[data-flow="${i}"]`);
    ok('System strip changes with each choice', (await p.$$eval('#flow .thumb', (t) => t.filter((x) => !x.hidden).length)) === 1 && (await p.textContent('#say')).startsWith('Brain'));
    const pu = () => p.$eval('.pu', (x) => getComputedStyle(x).offsetDistance);
    await p.click('[data-motion=eco]');
    // The browser finishes a pause on the next frame, so let it land before measuring.
    await p.waitForTimeout(200);
    const a = await pu();
    await p.waitForTimeout(400);
    ok('Opening animation pauses', a === (await pu()));
    await p.context().close();
    for (const [r, id] of [['/twins/tumour/', 'tissue'], ['/twins/reactor/', 'reactor'], ['/twins/motor/', 'motor']]) {
      p = await open(r);
      const before = await p.evaluate(() => window.__loaded);
      await p.click(`[data-live=${id}]`);
      await p.waitForSelector(`.live.drawn #c-${id}`, { timeout: 40000 });
      const on = (await p.getAttribute(`[data-live=${id}]`, 'aria-pressed')) === 'true';
      await p.click(`[data-live=${id}]`);
      ok(`${r}: runs live on request, then returns to the picture`, !before && on && (await p.isVisible('.shot')) && !p.errors.length, p.errors.join());
      await p.context().close();
    }
    p = await open('/twins/transmission-line/');
    await near(p);
    const got = [];
    for (const s of ['40,0', '20,0.008', '0,0.016']) {
      await p.click(`[data-split="${s}"]`);
      await p.waitForFunction(() => Math.abs(+document.querySelector('#v-est').textContent - document.querySelector('#v-true').textContent) <= 0.03, null, { timeout: 20000 }).catch(() => {});
      got.push([await p.textContent('#v-true'), await p.textContent('#v-est')]);
    }
    ok('Transmission line: three causes, one total loss', got.every((g) => g[0] === got[0][0] && Math.abs(g[1] - g[0]) <= 0.03), JSON.stringify(got));
    await setRange(p, '#time', 300);
    await p.waitForTimeout(300);
    ok('Transmission line: time slider pauses and scrubs', (await p.textContent('#t-out')) === '2.7 ns' && !p.errors.length, p.errors.join());
  }
});
