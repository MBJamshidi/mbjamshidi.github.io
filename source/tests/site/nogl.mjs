// WebGL switched off: the pictures stay and the models still compute.
import { ok, run, setRange } from './lib.mjs';

await run('nogl', async ({ open }) => {
  for (const r of ['/', '/twins/bridge/']) {
    const p = await open(r);
    await p.evaluate(() => document.querySelector('#bridge').scrollIntoView());
    await p.waitForSelector('.no-gl', { timeout: 20000 });
    await setRange(p, '#damage', 30);
    await p.waitForFunction(() => Math.abs(parseFloat(document.querySelector('#v-est').textContent) - 70) < 2, null, { timeout: 20000 }).catch(() => {});
    ok(`${r}: picture stays, no dead buttons, twin still computes`, (await p.isVisible('#bridge .poster.l')) && (await p.$$eval('[data-live]', (a) => a.every((b) => b.hidden))) && Math.abs(parseFloat(await p.textContent('#v-est')) - 70) < 2, await p.textContent('#v-est'));
  }
  let p = await open('/twins/transmission-line/');
  await p.waitForSelector('.no-gl', { timeout: 20000 });
  ok('/twins/transmission-line/: picture stays and the charts work', (await p.isVisible('#hero .poster.l')) && (await p.getAttribute('#tr-f', 'points')).length > 200);
  p = await open('/twins/motor/');
  await p.click('[data-live=motor]');
  await p.waitForSelector('.no-gl', { timeout: 20000 });
  ok('/twins/motor/: falls back to the picture', await p.isVisible('.shot'));
}, { gl: false });
