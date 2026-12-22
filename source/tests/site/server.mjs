// A small static server that behaves like GitHub Pages: directory indexes, a redirect to the
// trailing slash, gzip, and 404.html for anything missing.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg',
  woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain; charset=utf-8', bib: 'application/x-bibtex',
};

export function serve(root = 'dist', port = 0) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file = path.join(base, path.normalize(decodeURIComponent(url.pathname)));
    let code = 200;
    if (!file.startsWith(base)) file = path.join(base, '404.html');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!url.pathname.endsWith('/')) return res.writeHead(301, { location: url.pathname + '/' + url.search }).end();
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) {
      code = 404;
      file = path.join(base, '404.html');
    }
    const ext = path.extname(file).slice(1);
    const head = { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': 'max-age=600' };
    let body = fs.readFileSync(file);
    if (/html|css|js|svg|xml|txt|bib/.test(ext) && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
      body = zlib.gzipSync(body);
      head['content-encoding'] = 'gzip';
    }
    res.writeHead(code, head).end(body);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

if (process.argv[1]?.endsWith('server.mjs')) console.log((await serve(process.argv[2] ?? 'dist', Number(process.argv[3] ?? 4321))).url);
