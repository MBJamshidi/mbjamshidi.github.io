import fs from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { bibtex, details, type Citable } from '../../src/lib/bibtex';
import { fold, matches } from '../../src/lib/search';

const DIR = 'src/content/publications/';
const pubs = fs.readdirSync(DIR).map((f) => parse(fs.readFileSync(DIR + f, 'utf8')) as Citable);
const find = (doi: string) => pubs.find((p) => p.doi === doi)!;

test('DOIs, keys and titles are unique', () => {
  for (const k of ['doi', 'key', 'title'] as const) expect(new Set(pubs.map((p) => p[k].toLowerCase())).size).toBe(pubs.length);
});

test('every BibTeX entry has its required fields and balanced braces', () => {
  for (const p of pubs) {
    const b = bibtex(p);
    expect(b).toMatch(/^@(article|inproceedings|incollection)\{[a-z0-9]+,\n/);
    for (const f of ['title', 'author', 'year', 'doi', p.type === 'journal' ? 'journal' : 'booktitle']) expect(b).toMatch(new RegExp(`\\n  ${f} +=`));
    expect(b.split('{').length).toBe(b.split('}').length);
    expect(b).not.toMatch(/(?<!\\)&|undefined|null/);
  }
});

test('BibTeX escapes, protects and orders names', () => {
  const b = bibtex({ title: 'AI & COVID-19 at 42SiCr', authors: [{ given: 'Zdeněk', family: 'Peroutka' }, { given: '', family: 'Solo' }], venue: 'A & B', year: 2020, type: 'journal', volume: '2', number: '3', pages: '4-9', doi: '10.1/x', key: 'k' });
  expect(b).toContain('title     = {{AI} \\& {COVID-19} at {42SiCr}}');
  expect(b).toContain('author    = {Peroutka, Zdeněk and Solo}');
  expect(b).toContain('pages     = {4--9}');
});

test('page details read well', () => {
  expect(details(find('10.1007/s44230-026-00173-2'))).toBe('6(4), 691–722');
  expect(details(find('10.3390/computation14090208'))).toBe('14(9), 208');
});

test('search ignores accents, case and word order', () => {
  const text = fold('An intelligent digital twinning approach Zdeněk Peroutka 10.1016/j.asoc.2024.111327');
  expect(matches(text, 'peroutka TWINNING')).toBe(true);
  expect(matches(text, 'j.asoc.2024')).toBe(true);
  expect(matches(text, 'peroutka antenna')).toBe(false);
  expect(matches(text, '   ')).toBe(true);
});
