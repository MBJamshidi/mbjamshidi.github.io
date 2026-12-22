// npm run add-paper -- 10.1234/example
// Creates the publication file from the DOI record. Read it before you commit it.
import fs from 'node:fs';
import { parse, stringify } from 'yaml';
import { clean, crossref } from './crossref.mjs';

const doi = (process.argv[2] ?? '').replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
if (!/^10\.\d{4,9}\/\S+$/.test(doi)) {
  console.error('Usage: npm run add-paper -- 10.1234/example');
  process.exit(1);
}
const DIR = 'src/content/publications/';
const existing = fs.readdirSync(DIR).map((f) => ({ f, ...parse(fs.readFileSync(DIR + f, 'utf8')) }));
const dup = existing.find((p) => p.doi.toLowerCase() === doi.toLowerCase());
if (dup) {
  console.error(`Already listed in ${DIR}${dup.f}`);
  process.exit(1);
}
const m = await crossref(doi);
const type = { 'journal-article': 'journal', 'proceedings-article': 'conference', 'book-chapter': 'chapter' }[m.type];
if (!type) {
  console.error(`This is a "${m.type}". Only journal articles, conference papers and book chapters are listed.`);
  process.exit(1);
}
const year = (m['published-print'] ?? m.published ?? m.issued)['date-parts'][0][0];
const title = clean(m.title[0]);
let self = 0;
const authors = m.author.map((a) => {
  const mine = /jamshidi/i.test(a.family ?? '') && /behdad|^mohammad$|^m\.?( ?b\.?)?$/i.test(a.given ?? '');
  if (mine) self++;
  return { given: clean(a.given ?? ''), family: clean(a.family ?? a.name), ...(mine ? { self: true } : {}) };
});
const word = title.split(/[^\p{L}\p{N}]+/u).find((w) => w.length > 3) ?? 'paper';
let key = `jamshidi${year}${word.normalize('NFKD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
while (existing.some((p) => p.key === key)) key += 'b';
const data = {
  title,
  authors,
  venue: clean(m['container-title']?.at(type === 'chapter' ? -1 : 0)),
  ...(type === 'chapter' && m.publisher ? { publisher: clean(m.publisher) } : {}),
  year,
  type,
  ...(m.volume ? { volume: m.volume } : {}),
  ...(m.issue ? { number: m.issue } : {}),
  ...(m.page || m['article-number'] ? { pages: m.page ?? m['article-number'] } : {}),
  doi: doi.toLowerCase(),
  key,
  topics: ['Digital twins'],
};
const file = `${DIR}${key}.yaml`;
fs.writeFileSync(file, stringify(data, { lineWidth: 0 }));
console.log(`Wrote ${file}\nNow check the title and authors, and set the topics (see TOPICS in src/lib/site.ts).`);
if (self !== 1) console.log('Add "self: true" to one author. The script could not tell which one.');
