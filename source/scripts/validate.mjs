// Checks the content files before a build: numbers, duplicates, references and wording.
// Astro checks the shape of each file. This checks what a schema cannot see.
import fs from 'node:fs';
import { parse } from 'yaml';

const read = (dir) => fs.readdirSync(`src/content/${dir}`).map((f) => ({ id: f.replace('.yaml', ''), ...parse(fs.readFileSync(`src/content/${dir}/${f}`, 'utf8')) }));
const pubs = read('publications');
const twins = read('twins');
const projects = read('projects');
const errors = [];
const fail = (m) => errors.push(m);
const unique = (list, key, what) => {
  const seen = new Map();
  for (const x of list) {
    const v = key(x);
    if (seen.has(v)) fail(`${what} used twice: ${v} (${seen.get(v)}, ${x.id})`);
    seen.set(v, x.id);
  }
};

unique(pubs, (p) => p.doi.toLowerCase(), 'DOI');
unique(pubs, (p) => p.key, 'BibTeX key');
unique(pubs, (p) => p.title.toLowerCase().replace(/[^a-z0-9]/g, ''), 'Title');
unique(projects, (p) => p.repo.toLowerCase(), 'Repository');
const dois = new Set(pubs.map((p) => p.doi.toLowerCase()));
for (const t of twins) {
  for (const p of t.papers) if (!dois.has(p.doi.toLowerCase())) fail(`${t.id}: no publication file for ${p.doi}`);
  for (const c of t.code ?? []) if (!projects.some((p) => p.repo === c.url)) fail(`${t.id}: ${c.url} is not in the project list`);
  for (const theme of ['dark', 'light']) for (const w of [720, 1280]) if (!fs.existsSync(`public/art/${t.art}-${theme}-${w}.webp`)) fail(`${t.id}: missing picture ${t.art}-${theme}-${w}`);
  if (!fs.existsSync(`public/og/${t.id}.jpg`)) fail(`${t.id}: missing share picture`);
}
for (const p of projects) {
  if (p.paper && !dois.has(p.paper.toLowerCase())) fail(`${p.id}: no publication file for ${p.paper}`);
  if (p.twin && !twins.some((t) => t.id === p.twin)) fail(`${p.id}: no twin called ${p.twin}`);
}
const year = new Date().getUTCFullYear() + 1;
for (const p of pubs) if (p.year < 1990 || p.year > year) fail(`${p.id}: check the year ${p.year}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${pubs.length} publications, ${twins.length} twins, ${projects.length} projects: no problems found`);
