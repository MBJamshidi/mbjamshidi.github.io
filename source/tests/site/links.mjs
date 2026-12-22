// Every internal address in every page must lead to a real file and a real anchor. Also checks page metadata.
import fs from 'node:fs';
import path from 'node:path';
import { DIST, files, ok, ROUTES, run } from './lib.mjs';

await run('links', async ({ open, base }) => {
  const ids = new Map();
  const html = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
  const idsOf = (f) => ids.get(f) ?? ids.set(f, new Set([...html(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))).get(f);
  const pages = files.filter((f) => f.endsWith('.html'));
  const broken = [];
  const outside = new Set();
  const used = new Set();
  let n = 0;
  for (const f of pages) {
    const from = new URL('/' + f.replace(/index\.html$/, ''), base);
    const urls = [...html(f).matchAll(/\b(?:href|src|data-scene)="([^"]+)"/g)].map((m) => m[1]);
    for (const m of html(f).matchAll(/srcset="([^"]+)"/g)) urls.push(...m[1].split(',').map((x) => x.trim().split(' ')[0]));
    for (const raw of urls) {
      const u = new URL(raw.replace(/&amp;|&#38;/g, '&'), from);
      if (u.origin !== base) {
        if (!u.href.startsWith('https://mbjamshidi.github.io')) outside.add(u.href);
        continue;
      }
      n++;
      const file = (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname).slice(1);
      used.add(file);
      if (!files.includes(file)) broken.push(`${f} -> ${raw}`);
      else if (u.hash && file.endsWith('.html') && !idsOf(file).has(decodeURIComponent(u.hash.slice(1)))) broken.push(`${f} -> ${raw} (no such anchor)`);
    }
  }
  ok('Internal links and files resolve, anchors included', !broken.length, broken.join('; ') || `${n} addresses in ${pages.length} pages`);
  const dup = pages.filter((f) => [...html(f).matchAll(/\sid="([^"]+)"/g)].length !== idsOf(f).size);
  ok('No repeated ids', !dup.length, dup.join());
  const hosts = [...new Set([...outside].map((u) => new URL(u).host))].sort();
  const allowed = ['doi.org', 'github.com', 'hdl.handle.net', 'huggingface.co', 'ieeexplore.ieee.org', 'orcid.org', 'scholar.google.com', 'www.linkedin.com'];
  ok('Outside links go only to scholarly and profile sites, over https', hosts.every((h) => allowed.includes(h)) && [...outside].every((u) => u.startsWith('https:')), `${outside.size} links: ${hosts.join(', ')}`);
  if (process.env.REPORT) fs.writeFileSync(path.join(process.env.REPORT, 'outside-links.txt'), [...outside].sort().join('\n') + '\n');

  const meta = pages.map((f) => ({ f, title: html(f).match(/<title>([^<]+)/)?.[1], desc: html(f).match(/name="description" content="([^"]+)/)?.[1], canonical: html(f).match(/rel="canonical" href="([^"]+)/)?.[1], og: html(f).match(/og:image" content="https:\/\/mbjamshidi\.github\.io\/([^"]+)/)?.[1], h1: (html(f).match(/<h1/g) ?? []).length, robots: /noindex/.test(html(f)) }));
  ok('Unique titles and descriptions', new Set(meta.map((m) => m.title)).size === pages.length && new Set(meta.map((m) => m.desc)).size === pages.length);
  ok('One h1 per page', meta.every((m) => m.h1 === 1));
  ok('Canonical address on every page but 404, which is noindex', meta.every((m) => (m.f === '404.html' ? !m.canonical && m.robots : m.canonical === 'https://mbjamshidi.github.io/' + m.f.replace('index.html', '') && !m.robots)));
  ok('Share pictures exist', meta.every((m) => files.includes(m.og)));
  const bad = [];
  for (const f of pages) for (const m of html(f).matchAll(/ld\+json">(.+?)<\/script>/gs)) try { JSON.parse(m[1]); } catch { bad.push(f); }
  ok('Structured data parses', !bad.length, bad.join());
  const map = [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/mbjamshidi\.github\.io([^<]+)/g)].map((m) => m[1]).sort();
  ok('Sitemap lists every page', map.join() === ROUTES.join(), map.length);

  const errs = [];
  const badMath = [];
  for (const r of ROUTES) {
    const p = await open(r);
    // Browsers without error messages draw these wrongly, so check that each MathML part has the right number of children.
    if (await p.evaluate(() => [...document.querySelectorAll('msub,msup,mfrac,munder,mover')].some((e) => e.children.length !== 2))) badMath.push(r);
    await p.waitForLoadState('networkidle');
    const heading = await p.textContent('h1');
    if (!heading || p.errors.length || p.outside.length) errs.push(`${r}: ${p.errors} ${p.outside}`);
    await p.context().close();
  }
  ok('Every page opens with no console errors and no outside requests', !errs.length, errs.join('; ') || ROUTES.length + ' pages');

  ok('Equations are valid MathML', !badMath.length, badMath.join());

  for (const r of ['/nope', '/twins/nope/', '/a/b/c/d.html']) {
    const p = await open(r);
    const res = await p.request.get(base + r);
    const styled = await p.evaluate(() => getComputedStyle(document.querySelector('.btn.pri')).minHeight === '48px');
    await p.click('main .btn.pri');
    ok(`404 at ${r}: right status, styled, link home works`, res.status() === 404 && styled && new URL(p.url()).pathname === '/');
  }
  const p = await open('/twins/heart');
  ok('Address without the last slash redirects', new URL(p.url()).pathname === '/twins/heart/');
  // Walk the site as a visitor would.
  await p.click('#nav >> text=Publications');
  await p.click('#nav >> text=Code');
  await p.click('text=Twin page >> nth=0');
  await p.click('.pager a:last-child');
  await p.click('.crumb a:first-child');
  await p.click('#nav >> text=About');
  await p.click('#nav >> text=Contact');
  ok('Menus, breadcrumbs, pager and contact link work by clicking', p.url() === base + '/#contact' && !p.errors.length, p.url().replace(base, ''));
});
