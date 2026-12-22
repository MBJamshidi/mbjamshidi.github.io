/** Lower case, no accents, plain hyphens: so "peroutka zdenek" finds "Zdeněk Peroutka". */
export const fold = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2010-\u2015]/g, '-')
    .toLowerCase();

/** True when every word of the query appears somewhere in the text. `text` must already be folded. */
export const matches = (text: string, query: string): boolean =>
  fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => text.includes(w));
