// Page weight as sent (text compressed as GitHub Pages does), and paint and shift timings.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DIST, ok, run } from './lib.mjs';

await run('speed', async ({ open }) => {
  const gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(DIST, 'assets', f))).length / 1024;
  for (const f of ['site.js', 'home.js', 'bridge.js', 'line.js']) ok(`${f} at most 50 KB`, gz(f) <= 50, gz(f).toFixed(1) + ' KB');
  for (const f of ['scenes.js', 'line-scene.js']) ok(`${f} (3D, on demand) at most 250 KB`, gz(f) <= 250, gz(f).toFixed(1) + ' KB');
  for (const [r, limit] of [['/', 1500], ['/twins/', 1500], ['/twins/tumour/', 1000], ['/publications/', 600], ['/code/', 400], ['/about/', 400]]) for (const phone of [false, true]) {
    const p = await open('/about/', { viewport: { width: phone ? 390 : 1440, height: phone ? 844 : 900 }, deviceScaleFactor: phone ? 3 : 1, isMobile: phone });
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: phone ? 4 : 1 });
    // 9 Mbit/s and 170 ms for the phone, about a good 4G line.
    if (phone) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 170, downloadThroughput: 9e6 / 8, uploadThroughput: 1e6 });
    let bytes = 0;
    let n = 0;
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; n++; });
    await p.addInitScript(() => {
      window.__v = { lcp: 0, cls: 0 };
      new PerformanceObserver((l) => (window.__v.lcp = l.getEntries().at(-1).startTime)).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__v.cls += e.value))).observe({ type: 'layout-shift', buffered: true });
    });
    await p.goto(new URL(r, p.url()).href, { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    const v = await p.evaluate(() => window.__v);
    ok(`${r} ${phone ? 'phone, slowed' : 'desktop'}: under ${limit} KB, LCP under 2.5 s, CLS under 0.1`, bytes / 1024 < limit && v.lcp < 2500 && v.lcp > 0 && v.cls < 0.1, `${Math.round(bytes / 1024)} KB in ${n} files, LCP ${(v.lcp / 1000).toFixed(2)} s, CLS ${v.cls.toFixed(3)}`);
    await p.context().close();
  }
});
