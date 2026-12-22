// npm run test:site            every browser check
// npm run test:site -- links   one of them
import { spawnSync } from 'node:child_process';

const all = [['links'], ['look'], ['access', 'dark'], ['access', 'light'], ['layout'], ['keyboard'], ['catalogue'], ['demos', 'bridge'], ['demos', 'rest'], ['fallback'], ['nogl'], ['contrast', 'dark'], ['contrast', 'light'], ['speed']];
const only = process.argv.slice(2);
let bad = 0;
for (const [name, ...args] of all.filter(([n]) => !only.length || only.includes(n))) {
  console.log(`\n${name} ${args.join(' ')}`);
  if (spawnSync(process.execPath, [`tests/site/${name}.mjs`, ...args], { stdio: 'inherit' }).status) bad++;
}
console.log(bad ? `\n${bad} suites failed` : '\nAll suites passed');
process.exit(bad ? 1 : 0);
