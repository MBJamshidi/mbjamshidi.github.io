// npm run preview:files
// Writes two copies of the built site for reading without a server:
//   preview/index.html  a folder of linked pages
//   preview/site.html   the whole site in one file
// Both ask search engines to stay away.
import fs from 'node:fs';
import path from 'node:path';
import { pages, relativise } from './relative.mjs';

const OUT = 'preview';
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync('dist', OUT, { recursive: true });
for (const f of ['robots.txt', 'sitemap.xml', '.nojekyll']) fs.rmSync(path.join(OUT, f), { force: true });
const NOINDEX = '<meta name="robots" content="noindex">';
const quiet = (html) => (html.includes('content="noindex"') ? html : html.replace('<title>', NOINDEX + '<title>'));

// The folder copy: folder links gain "index.html", because a file browser does not add it.
for (const f of pages(OUT)) {
  const depth = f.split(path.sep).length - 1;
  const file = path.join(OUT, f);
  let html = quiet(fs.readFileSync(file, 'utf8'));
  if (f === '404.html') html = relativise(html, '', true);
  html = html.replace(/\bhref="(\.{1,2}\/[^"?#]*|[a-z][a-z-]*\/[^"?#:]*)([?#][^"]*)?"/g, (m, p, rest = '') => (p.endsWith('/') ? `href="${p}index.html${rest}"` : m));
  fs.writeFileSync(file, html);
  if (depth > 5) throw new Error('Unexpected depth');
}

// The single file: pages and files as data, shown in a frame.
const b64 = (f) => fs.readFileSync(path.join('dist', f)).toString('base64');
const TYPES = { js: 'text/javascript', webp: 'image/webp', svg: 'image/svg+xml' };
const files = {};
const css = (f) =>
  fs.readFileSync(path.join('dist/assets', f), 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (_, u) => `url(data:font/woff2;base64,${b64('assets/' + u)})`);
const styles = { 'assets/site.css': css('site.css'), 'assets/katex.css': css('katex.css') };
for (const dir of ['assets', 'art', 'posters'])
  for (const f of fs.readdirSync(path.join('dist', dir))) {
    const ext = path.extname(f).slice(1);
    // One size of each picture is enough here: the large opening picture and the small ones for the rest.
    if (!TYPES[ext] || (dir === 'art' && !(f.startsWith('hero') ? /1800/ : /720/).test(f))) continue;
    files[`${dir}/${f}`] = [TYPES[ext], b64(`${dir}/${f}`)];
  }
files['favicon.svg'] = [TYPES.svg, b64('favicon.svg')];
const html = Object.fromEntries(pages('dist').map((f) => ['/' + f.split(path.sep).join('/').replace(/index\.html$/, ''), quiet(fs.readFileSync(path.join('dist', f), 'utf8'))]));
const data = JSON.stringify({ html, files, styles }).replace(/</g, '\\u003c');

function viewer() {
  const D = JSON.parse(document.getElementById('data').textContent);
  const blobs = {};
  const url = (name) => {
    if (!blobs[name]) {
      const [type, body] = D.files[name];
      blobs[name] = URL.createObjectURL(new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type }));
    }
    return blobs[name];
  };
  let frame;
  const show = () => {
    const at = new URL(decodeURI(location.hash.slice(1)) || '/', 'http://site');
    const page = D.html[at.pathname] ? at.pathname : D.html[at.pathname + '/'] ? at.pathname + '/' : '/404.html';
    const here = new URL(page, 'http://site');
    const name = (u) => new URL(u, here).pathname.slice(1);
    const doc = D.html[page]
      .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, u) => `<style>${D.styles[name(u)]}</style>`)
      .replace(/ srcset="[^"]*" sizes="[^"]*"/g, '')
      .replace(/\b(src|data-scene)="([^"]+)"/g, (_, a, u) => `${a}="${url(name(u).replace(/^art\/(hero-\w+)-1000/, 'art/$1-1800'))}"`)
      .replace(/<link rel="icon"[^>]*>/, '')
      .replace('<head>', `<head><script>window.__search=${JSON.stringify(at.search).replace(/</g, '\\u003c')}<\/script>`);
    const next = document.createElement('iframe');
    next.title = 'Site preview';
    next.allow = 'clipboard-write';
    next.srcdoc = doc;
    next.onload = () => {
      const w = next.contentWindow;
      document.title = next.contentDocument.title;
      next.contentDocument.addEventListener('click', (e) => {
        const a = e.target.closest('a[href]');
        const href = a && a.getAttribute('href');
        if (!href || /^(https?|blob):/.test(href)) return;
        e.preventDefault();
        const to = new URL(href, 'http://site' + page + at.search);
        // Same page: let the frame scroll. Another page: change the outer address, so Back works.
        if (href.startsWith('#')) w.location.hash = to.hash;
        else location.hash = to.pathname + to.search + to.hash;
      });
      if (at.hash) w.location.hash = at.hash;
      w.focus();
    };
    if (frame) frame.remove();
    document.body.append((frame = next));
  };
  addEventListener('hashchange', show);
  show();
}
fs.writeFileSync(
  path.join(OUT, 'site.html'),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${NOINDEX}<title>Site preview</title><style>html,body{margin:0;height:100%;background:#FFFFFF}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style></head><body><script type="application/json" id="data">${data}</script><script>(${viewer.toString()})()</script></body></html>`,
);
console.log('preview/site.html', (fs.statSync(OUT + '/site.html').size / 1e6).toFixed(1) + ' MB');
