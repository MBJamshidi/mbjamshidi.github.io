// Turns the root-absolute addresses in the built pages into relative ones, so the site works from any folder.
// 404.html keeps absolute addresses, because GitHub Pages serves it at whatever address was not found.
import fs from 'node:fs';
import path from 'node:path';

// Google's ownership file is not a page. It must be published exactly as it is.
export const pages = (dir) =>
  fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(f)).sort();

/** `up` is the way back to the site root, such as "../../". `index` adds index.html for use without a server. */
export function relativise(html, up, index = false) {
  const fix = (url) => {
    if (!url.startsWith('/') || url.startsWith('//')) return url;
    const [, file, rest] = url.match(/^\/([^?#]*)(.*)$/);
    const page = file === '' || file.endsWith('/');
    return ((up + file + (page && index ? 'index.html' : '')) || './') + rest;
  };
  return html
    .replace(/\b(href|src|data-scene)="(\/[^"]*)"/g, (_, a, u) => `${a}="${fix(u)}"`)
    .replace(/\bsrcset="([^"]*)"/g, (_, s) => `srcset="${s.split(',').map((x) => x.trim().replace(/^\S+/, fix)).join(', ')}"`);
}

if (process.argv[1]?.endsWith('relative.mjs')) {
  for (const f of pages('dist')) {
    if (f === '404.html') continue;
    const up = '../'.repeat(f.split(path.sep).length - 1);
    const p = path.join('dist', f);
    fs.writeFileSync(p, relativise(fs.readFileSync(p, 'utf8'), up));
  }
  console.log('Relative links written for', pages('dist').length - 1, 'pages');
}
