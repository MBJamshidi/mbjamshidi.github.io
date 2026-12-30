// Every internal address in every page must lead to a real file and a real anchor. Also checks page metadata.
import fs from 'node:fs';
import path from 'node:path';
import { DIST, files, ok, ROUTES, run } from './lib.mjs';

await run('links', async ({ open, base }) => {
  const ids = new Map();
  const html = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
  const idsOf = (f) => ids.get(f) ?? ids.set(f, new Set([...html(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))).get(f);
  const pages = files.filter((f) => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f)); // not Google's ownership file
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
  const ld = (f) => JSON.parse(html(f).match(/ld\+json">(.+?)<\/script>/s)[1])['@graph'];
  const words = (f) => html(f).replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const wrong = [];
  for (const f of pages.filter((f) => f !== '404.html')) {
    const g = ld(f);
    const [site, person, page] = g;
    const url = 'https://mbjamshidi.github.io/' + f.replace('index.html', '');
    if (site['@type'] !== 'WebSite' || person['@type'] !== 'Person' || site.about['@id'] !== person['@id'] || page.url !== url) wrong.push(f + ' site, person or page');
    if (!words(f).includes(person.name) || !words(f).includes(person.jobTitle) || !person.sameAs.every((u) => html(f).replace(/&#38;|&amp;/g, '&').includes(`href="${u}"`))) wrong.push(f + ' person not visible');
    const trail = g.find((x) => x['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
    const crumb = html(f).match(/class="crumb"[^>]*>(.*?)<\/p>/s)?.[1].replace(/<[^>]+>/g, '') ?? '';
    if (Boolean(crumb) !== trail.length > 0 || !trail.every((c) => crumb.includes(c.name))) wrong.push(f + ' breadcrumb');
    const cited = page.citation ?? page.mainEntity?.itemListElement?.map((i) => i.item).filter(Boolean) ?? [];
    for (const a of cited) if (!html(f).includes(`href="${a.url}"`) || !a.author.every((x) => words(f).includes(x.name))) wrong.push(`${f} ${a.url}`);
  }
  ok('Structured data repeats only what the page shows', !wrong.length, wrong.join('; '));
  const about = ld('about/index.html');
  ok('About is a ProfilePage whose main entity is the person, with every name written on the page', about[2]['@type'] === 'ProfilePage' && about[2].mainEntity['@id'] === about[1]['@id'] && about[1].alternateName.every((n) => words('about/index.html').includes(n)));
  ok('The publication list describes all 75 papers', ld('publications/index.html')[2].mainEntity.itemListElement.length === 75);
  const vague = meta.filter((m) => m.f !== '404.html' && (!/Mohammad Behdad Jamshidi/.test(m.title) || m.title.length > 90 || m.desc.length < 70 || m.desc.length > 200));
  ok('Titles name the researcher, descriptions are 70 to 200 characters', !vague.length, vague.map((m) => m.f).join());
  const empty = files.filter((f) => f !== '.nojekyll' && !fs.statSync(path.join(DIST, f)).isDirectory() && !fs.statSync(path.join(DIST, f)).size);
  ok('No empty files, and every page has its icons', !empty.length && pages.every((f) => ['favicon.ico', 'favicon.svg', 'icon-192.png', 'apple-touch-icon.png'].every((i) => html(f).includes(i) && files.includes(i))), empty.join());
  const dates = [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].map((m) => m[1]);
  ok('Every sitemap entry has a date that is not in the future', dates.length === ROUTES.length && dates.every((d) => new Date(d) <= new Date()));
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
  await p.click('.pr-nav >> text=Publications');
  await p.click('.pr-nav >> text=Code');
  await p.click('text=Twin page >> nth=0');
  await p.click('.pager a:last-child');
  await p.click('.crumb a:first-child');
  await p.click('.pr-nav >> text=About');
  await p.click('.pr-nav >> text=Contact');
  ok('Menus, breadcrumbs, pager and contact link work by clicking', p.url() === base + '/#contact' && !p.errors.length, p.url().replace(base, ''));
});
