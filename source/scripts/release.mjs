// Copies the finished site to the top of the repository, which is what GitHub Pages serves.
// Removes only files that an earlier release put there.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('..');
const LIST = 'published-files.txt';
if (!fs.existsSync('dist/index.html') || !fs.existsSync(path.join(ROOT, '.git'))) throw new Error('Run "npm run build" first, inside the source folder of the repository.');
const old = fs.existsSync(LIST) ? fs.readFileSync(LIST, 'utf8').split('\n').filter(Boolean) : [];
const now = fs.readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative('dist', path.join(f.parentPath, f.name)).split(path.sep).join('/')).sort();
for (const f of old) if (!now.includes(f)) fs.rmSync(path.join(ROOT, f), { force: true });
fs.cpSync('dist', ROOT, { recursive: true });
fs.writeFileSync(LIST, now.join('\n') + '\n');
console.log(`${now.length} files ready to commit`);
