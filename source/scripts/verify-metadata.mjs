// npm run verify-metadata
// Compares every publication file with its Crossref record. Needs a network connection, so it is not part of the build.
import fs from 'node:fs';
import { parse } from 'yaml';
import { crossref, loose } from './crossref.mjs';

const DIR = 'src/content/publications/';
const files = fs.readdirSync(DIR);
let bad = 0;
const results = [];
for (const f of files) {
  const p = parse(fs.readFileSync(DIR + f, 'utf8'));
  const notes = [];
  try {
    const m = await crossref(p.doi);
    if (loose(m.title?.[0] ?? '') !== loose(p.title)) notes.push(`title: ${m.title?.[0]}`);
    const names = (m.author ?? []).map((a) => loose((a.given ?? '') + (a.family ?? a.name ?? '')));
    if (names.join() !== p.authors.map((a) => loose(a.given + a.family)).join()) notes.push('authors differ');
    const years = ['published-print', 'published-online', 'published', 'issued'].flatMap((k) => m[k]?.['date-parts']?.[0]?.[0] ?? []);
    if (!years.includes(p.year)) notes.push(`year: ${[...new Set(years)]}`);
    if (![...(m['container-title'] ?? [])].some((c) => loose(c) === loose(p.venue))) notes.push(`venue: ${m['container-title']}`);
    if (p.volume && m.volume && m.volume !== p.volume) notes.push(`volume: ${m.volume}`);
    if ((m['update-to'] ?? []).length || (m['updated-by'] ?? []).some((u) => u.type === 'retraction')) notes.push('has an update or retraction notice');
  } catch (e) {
    notes.push(e.message);
  }
  if (notes.length) bad++;
  results.push({ doi: p.doi, ok: !notes.length, notes });
  if (notes.length) console.log(p.doi, notes.join('; '));
  await new Promise((r) => setTimeout(r, 250));
}
console.log(`${files.length - bad} of ${files.length} records match Crossref`);
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ checked: new Date().toISOString(), results }, null, 1));
process.exit(bad ? 1 : 0);
