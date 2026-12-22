import { KINDS, ok, run } from './lib.mjs';

await run('keyboard', async ({ open, near }) => {
  for (const r of KINDS) {
    const p = await open(r, { reducedMotion: 'reduce' });
    const stops = await p.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,summary,[tabindex="0"]')].filter((e) => !e.disabled && e.checkVisibility({ visibilityProperty: true })).length);
    let seen = 0;
    const bare = [];
    const under = [];
    for (let i = 0; i < Math.min(stops + 5, 160); i++) {
      await p.keyboard.press('Tab');
      const s = await p.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const own = getComputedStyle(e);
        const card = e.closest('.tc') && getComputedStyle(e.closest('.tc'));
        const ring = (c) => c && c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2;
        const b = e.getBoundingClientRect();
        const covered = !e.closest('.top') && !e.classList.contains('skip') && b.bottom < 72 && b.height > 0;
        return { name: (e.getAttribute('aria-label') || e.textContent.trim() || e.id).slice(0, 30), ring: ring(own) || ring(card), covered };
      });
      if (!s) break;
      seen++;
      if (!s.ring) bare.push(s.name);
      if (s.covered) under.push(s.name);
    }
    ok(`${r}: Tab reaches the controls, each with a visible ring and none hidden by the header`, seen >= Math.min(stops, 160) * 0.97 && !bare.length && !under.length, `${seen} of ${stops} stops ${bare} ${under}`);
    await p.context().close();
  }
  let p = await open('/publications/');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  ok('Skip link moves focus to the main content', await p.evaluate(() => location.hash === '#main' && document.activeElement.id === 'main'));

  p = await open('/', { reducedMotion: 'reduce' });
  await near(p);
  await p.focus('#damage');
  for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
  ok('Bridge slider by arrow keys', (await p.inputValue('#damage')) === '10' && (await p.textContent('#dmg-out')) === '10%');

  p = await open('/publications/', { viewport: { width: 390, height: 844 } });
  const visible = () => p.$eval('#nav', (n) => getComputedStyle(n).visibility);
  ok('Closed phone menu is out of reach', (await visible()) === 'hidden');
  await p.focus('#menu');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(350);
  ok('Phone menu opens by keyboard', (await visible()) === 'visible' && (await p.getAttribute('#menu', 'aria-expanded')) === 'true');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(350);
  ok('Escape closes it and focus returns', (await visible()) === 'hidden' && (await p.evaluate(() => document.activeElement.id)) === 'menu');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  await p.click('#nav >> text=Twins');
  ok('Phone menu links work', new URL(p.url()).pathname === '/twins/');
  await p.focus('[data-filter=field][data-value=energy]');
  await p.keyboard.press('Space');
  ok('Filter by keyboard', (await p.textContent('#twin-count')) === '2 of 13 twins', await p.textContent('#say'));
});
