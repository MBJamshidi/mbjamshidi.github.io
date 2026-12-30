import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const dates = parse(readFileSync('src/data/updated.yaml', 'utf8')) as Record<string, string>;

/** When the page last really changed. The build stops if a page has no date. */
export function updated(path: string): string {
  const day = dates[path];
  if (!day || !/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error(`Add ${path} to src/data/updated.yaml`);
  return day;
}
