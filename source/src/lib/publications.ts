import { getCollection, type CollectionEntry } from 'astro:content';

export type Paper = CollectionEntry<'publications'>['data'];

/** All papers, newest first, then by title. */
export async function allPapers(): Promise<Paper[]> {
  const list = (await getCollection('publications')).map((e) => e.data);
  for (const field of ['doi', 'key'] as const) {
    const seen = new Set<string>();
    for (const p of list) {
      const v = p[field].toLowerCase();
      if (seen.has(v)) throw new Error(`Duplicate ${field} in publications: ${v}`);
      seen.add(v);
    }
  }
  return list.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'en'));
}

/** Look papers up by DOI. The build stops if one is missing, so no page can cite a paper that is not in the list. */
export async function paperFinder(): Promise<(doi: string) => Paper> {
  const by = new Map((await allPapers()).map((p) => [p.doi.toLowerCase(), p]));
  return (doi) => {
    const p = by.get(doi.toLowerCase());
    if (!p) throw new Error(`No publication file has the DOI ${doi}`);
    return p;
  };
}
