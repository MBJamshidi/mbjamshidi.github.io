// Reads one DOI record from Crossref. Used by add-paper.mjs and verify-metadata.mjs.
export async function crossref(doi) {
  for (let i = 0; i < 5; i++) {
    const res = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi));
    if (res.ok) return (await res.json()).message;
    if (res.status === 404) throw new Error(`Crossref has no record for ${doi}`);
    await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
  }
  throw new Error(`Crossref did not answer for ${doi}`);
}

export const clean = (s = '') =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
export const loose = (s) => clean(s).normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
