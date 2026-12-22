import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const seen = new Map<string, string>();

/** Address of a bundled file, with a short content hash so browsers fetch it again after it changes. */
export function asset(name: string): string {
  let url = seen.get(name);
  if (!url) {
    const hash = createHash('sha256').update(readFileSync(`public/assets/${name}`)).digest('hex').slice(0, 8);
    url = `/assets/${name}?v=${hash}`;
    seen.set(name, url);
  }
  return url;
}
