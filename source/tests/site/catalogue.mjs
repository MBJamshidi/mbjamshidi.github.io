// Search, filters, links into filtered views, BibTeX copy and export.
import fs from 'node:fs';
import { ok, run } from './lib.mjs';

await run('catalogue', async ({ open, base }) => {
  let p = await open('/publications/');
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const count = () => p.textContent('#pub-count');
  const shown = () => p.$$eval('#pubs > li', (l) => l.filter((x) => !x.hidden).length);
  const type = async (t) => { await p.fill('#q', t); return shown(); };
  ok('All 75 listed', (await shown()) === 75 && (await count()) === '75 publications');
  ok('Search: accents ignored', (await type('zdenek peroutka')) > 3, await count());
  ok('Search: word order ignored', (await type('twins cancer')) === (await type('cancer twins')) && (await shown()) > 0, await count());
  ok('Search: by DOI', (await type('10.1021/acsomega.6c08392')) === 1);
  ok('Search: by venue', (await type('acs omega')) === 1);
  ok('Search: special characters are harmless', (await type('(.*)[<b>"')) === 0 && (await p.isVisible('#pub-none')) && (await p.isDisabled('#pub-export')));
  await p.click('#pub-none button');
  ok('Clear brings all back', (await shown()) === 75 && !(await p.isVisible('#pub-none')));
  const totals = await p.$$eval('#pub-filter select', (ss) => ss.map((s) => [s.id, [...s.options].slice(1).map((o) => [o.value, +o.textContent.match(/\((\d+)\)/)[1]])]));
  let wrong = [];
  for (const [id, opts] of totals) for (const [v, n] of opts) { await p.selectOption('#' + id, v); if ((await shown()) !== n) wrong.push(v); await p.selectOption('#' + id, ''); }
  ok('Every filter shows as many papers as its label says', !wrong.length, wrong.join() || totals.map((t) => t[1].length).join(' + ') + ' options');
  ok('Years and types each add up to 75', totals.filter((t) => t[0] !== 'f-topic').every((t) => t[1].reduce((s, o) => s + o[1], 0) === 75));
  await p.selectOption('#f-topic', 'Digital twins');
  await p.selectOption('#f-year', '2023');
  await p.fill('#q', 'metaverse');
  const n = await shown();
  const url = p.url();
  ok('Filters combine and go into the address', n > 0 && n < 18 && /q=metaverse&year=2023&topic=Digital/.test(url), `${n} papers`);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pub-export')]);
  const bib = fs.readFileSync(await dl.path(), 'utf8');
  ok('Export holds just the papers shown', (bib.match(/^@/gm) ?? []).length === n && dl.suggestedFilename().endsWith(`-${n}.bib`), dl.suggestedFilename());
  await p.reload();
  ok('Reload keeps the filtered view', (await shown()) === n);
  await p.click('#pub-reset');
  const [all] = await Promise.all([p.waitForEvent('download'), p.click('#pub-export')]);
  const allBib = fs.readFileSync(await all.path(), 'utf8');
  const file = await (await p.request.get(base + '/publications.bib')).text();
  ok('Full export has 75 entries and equals the .bib file', (allBib.match(/^@/gm) ?? []).length === 75 && allBib === file);
  await p.click('#pubs > li:nth-child(4) [data-bib]');
  await p.waitForTimeout(150);
  ok('Copy BibTeX puts the entry on the clipboard', (await p.evaluate(() => navigator.clipboard.readText())) === (await p.textContent('#pubs > li:nth-child(4) pre')), await p.textContent('#say'));
  await p.click('#pubs > li:nth-child(2) summary');
  ok('BibTeX opens on the page', await p.isVisible('#pubs > li:nth-child(2) pre'));
  const doi = await p.$$eval('#pubs > li', (l) => l.every((x) => x.querySelector('.links a').href.startsWith('https://doi.org/10.')));
  ok('Every paper has a DOI link', doi);

  p = await open('/publications/?topic=Finance&year=nonsense');
  ok('Link to a topic works, bad values are ignored', (await shown()) === 4);
  p = await open('/publications/#keshmirineghab2022digital');
  await p.waitForTimeout(400);
  const spot = await p.evaluate(() => { const e = document.querySelector(':target'); return e && [e.id, Math.round(e.getBoundingClientRect().top)]; });
  ok('Link to one paper scrolls to it', spot && spot[1] >= 60 && spot[1] < 300, spot);

  p = await open('/twins/');
  const cards = () => p.$$eval('.tc', (l) => l.filter((x) => !x.hidden).length);
  const got = {};
  for (const [f, v] of [['field', 'life'], ['field', 'energy'], ['field', 'robots'], ['field', 'sea'], ['field', ''], ['evidence', 'published'], ['evidence', 'related'], ['evidence', 'concept'], ['evidence', 'demo'], ['evidence', '']]) { await p.click(`[data-filter=${f}][data-value="${v}"]`); got[v || f] = await cards(); }
  ok('Twin filters', got.life + got.energy + got.robots + got.sea === 13 && got.published + got.related + got.concept === 13 && got.field === 13, JSON.stringify(got));
  await p.click('[data-filter=field][data-value=sea]');
  await p.click('[data-filter=evidence][data-value=published]');
  ok('No match gives a way out', await p.isVisible('#twin-none'));
  await p.click('#twin-none button');
  ok('Show all restores every twin', (await cards()) === 13);
  p = await open('/twins/heart/');
  await p.click('.crumb a:nth-child(2)');
  ok('Breadcrumb opens the filtered catalogue', (await cards()) === 5 && p.url().endsWith('?field=life'));
  await p.click('.tc:not([hidden]) >> nth=2');
  ok('The whole card is a link', /\/twins\/cell\/$/.test(p.url()), p.url().replace(base, ''));
});
