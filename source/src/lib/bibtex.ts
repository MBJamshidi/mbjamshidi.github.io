export interface Citable {
  title: string;
  authors: { given: string; family: string }[];
  venue: string;
  series?: string | undefined;
  publisher?: string | undefined;
  year: number;
  type: 'journal' | 'conference' | 'chapter';
  volume?: string | undefined;
  number?: string | undefined;
  pages?: string | undefined;
  doi: string;
  key: string;
}

const KIND = {
  journal: ['article', 'journal'],
  conference: ['inproceedings', 'booktitle'],
  chapter: ['incollection', 'booktitle'],
} as const;

/** Characters that LaTeX treats as commands. Accented letters stay as UTF-8, which BibTeX and Biber both accept. */
export const tex = (s: string): string => s.replace(/[&%$#_]/g, '\\$&');

/** Protect words such as COVID-19, IoBNT or 42SiCr, whose capitals a bibliography style would otherwise change. */
export const protect = (title: string): string =>
  title
    .split(/(\s+)/)
    .map((w) => (/[A-Z0-9].*[A-Z]|[A-Z].*[0-9]|[a-z][A-Z]/.test(w) ? `{${w}}` : w))
    .join('');

export function bibtex(p: Citable): string {
  const [entry, container] = KIND[p.type];
  const fields: [string, string | undefined][] = [
    ['title', tex(protect(p.title))],
    ['author', p.authors.map((a) => (a.given ? `${a.family}, ${a.given}` : a.family)).join(' and ')],
    [container, tex(p.venue)],
    ['series', p.series && tex(p.series)],
    ['publisher', p.publisher && tex(p.publisher)],
    ['year', String(p.year)],
    ['volume', p.volume],
    ['number', p.number?.replace(/-/g, '--')],
    ['pages', p.pages?.replace(/-/g, '--')],
    ['doi', p.doi],
  ];
  const body = fields.filter(([, v]) => v).map(([k, v]) => `  ${k.padEnd(9)} = {${v}}`);
  return `@${entry}{${p.key},\n${body.join(',\n')}\n}`;
}

/** "14(9), 208" or "691–722", as shown on the page. */
export function details(p: Citable): string {
  const pages = p.pages?.replace(/-/g, '–');
  if (p.type !== 'journal') return pages ? `pp. ${pages}` : '';
  const vol = p.volume ? p.volume + (p.number ? `(${p.number.replace(/-/g, '–')})` : '') : '';
  return [vol, pages].filter(Boolean).join(', ');
}
