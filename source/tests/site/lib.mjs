import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve } from './server.mjs';

export const DIST = path.resolve(process.env.DIST ?? 'dist');
export const files = fs.readdirSync(DIST, { recursive: true }).map(String);
/** Every page as a visitor would address it. */
export const ROUTES = files.filter((f) => f.endsWith('index.html')).map((f) => '/' + f.replace(/index\.html$/, '')).sort();
export const KINDS = ['/', '/twins/', '/twins/tumour/', '/twins/heart/', '/twins/bridge/', '/twins/transmission-line/', '/publications/', '/code/', '/about/', '/missing/page/'];

let failed = 0;
export const results = [];
export const ok = (name, pass, detail = '') => {
  if (!pass) failed++;
  results.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  |  ${detail}`}`);
};

export async function run(name, fn, { gl = true } = {}) {
  const server = await serve(DIST);
  const browser = await chromium.launch({ args: gl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--disable-3d-apis'] });
  const open = async (route, { theme, init, base = server.url, ...o } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...o });
    const p = await ctx.newPage();
    p.errors = [];
    p.outside = [];
    p.on('pageerror', (e) => p.errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !/status of 404/.test(m.text()) && p.errors.push(m.text()));
    p.on('request', (r) => /^(https?|file):/.test(r.url()) && !r.url().startsWith(base) && p.outside.push(r.url()));
    if (theme) await p.addInitScript((t) => localStorage.getItem('page-theme') || localStorage.setItem('page-theme', t), theme);
    if (init) await p.addInitScript(init);
    await p.goto(base + route);
    return p;
  };
  const near = async (p, q = '[data-near]') => {
    await p.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'instant' }), q);
    await p.waitForSelector('.drawn', { timeout: 40000 });
  };
  try {
    await fn({ open, near, base: server.url, browser });
  } catch (e) {
    ok(name + ' finished', false, e.stack);
  }
  await browser.close();
  server.close();
  if (process.env.REPORT) fs.writeFileSync(path.join(process.env.REPORT, name + '.json'), JSON.stringify(results, null, 1));
  process.exit(failed ? 1 : 0);
}

export const setRange = (p, q, v) =>
  p.evaluate(([q, v]) => {
    const s = document.querySelector(q);
    s.value = v;
    s.dispatchEvent(new Event('input'));
  }, [q, v]);
