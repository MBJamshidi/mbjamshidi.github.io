import type { Paper } from './publications';
import { doiUrl, LINKS, NAME, SITE } from './site';

const ID = SITE + '/#person';

export const person = {
  '@type': 'Person',
  '@id': ID,
  name: NAME,
  url: SITE + '/',
  sameAs: [LINKS.scholar, LINKS.orcid, LINKS.ieee, LINKS.linkedin, LINKS.github, LINKS.huggingface],
  knowsAbout: ['Digital twins', 'Physics-informed neural networks', 'Human-informed neural networks', 'Internet of Bio-Nano Things'],
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Technology Sydney' },
};

export const website = { '@type': 'WebSite', name: NAME, url: SITE + '/', about: { '@id': ID } };

export const crumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

export const article = (p: Paper) => ({
  '@type': 'ScholarlyArticle',
  headline: p.title,
  author: p.authors.map((a) => ({ '@type': 'Person', name: `${a.given} ${a.family}`.trim(), ...(a.self ? { '@id': ID } : {}) })),
  datePublished: String(p.year),
  isPartOf: { '@type': p.type === 'journal' ? 'Periodical' : 'Book', name: p.venue },
  sameAs: doiUrl(p.doi),
});
