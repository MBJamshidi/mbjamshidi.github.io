import type { Paper } from './publications';
import { updated } from './updated';
import { ALIASES, doiUrl, LINKS, NAME, PROFILES, ROLE, SITE } from './site';

export const ID = SITE + '/#person';
const WEBSITE = SITE + '/#website';

// Everything said here is also written on the pages.
const person = {
  '@type': 'Person',
  '@id': ID,
  name: NAME,
  alternateName: ALIASES,
  url: SITE + '/',
  image: SITE + '/art/profile-behdad.webp',
  jobTitle: ROLE,
  description: 'Interdisciplinary researcher in digital twins that combine physics, data and human expertise.',
  identifier: { '@type': 'PropertyValue', propertyID: 'ORCID', value: LINKS.orcid.split('/').pop(), url: LINKS.orcid },
  sameAs: PROFILES.map(([url]) => url),
  knowsAbout: ['Digital twins', 'Physics-informed neural networks', 'Human-informed neural networks', 'Internet of Bio-Nano Things'],
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Technology Sydney' },
};

const website = { '@type': 'WebSite', '@id': WEBSITE, name: NAME, alternateName: ALIASES, url: SITE + '/', inLanguage: 'en', about: { '@id': ID }, publisher: { '@id': ID } };

interface Page {
  title: string;
  description: string;
  path: string;
  picture: string;
  page?: object | undefined;
  data?: object[];
}

/** One connected description per page: the site, the person, the page itself and anything extra. */
export const graph = ({ title, description, path, picture, page = {}, data = [] }: Page) => {
  const url = SITE + path;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      website,
      person,
      {
        '@type': 'WebPage',
        '@id': url + '#webpage',
        url,
        name: title,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': WEBSITE },
        ...(path === '/' ? { about: { '@id': ID } } : {}),
        author: { '@id': ID },
        primaryImageOfPage: { '@type': 'ImageObject', url: picture, width: 1200, height: 630 },
        dateModified: updated(path),
        ...(data.some((d) => '@type' in d && d['@type'] === 'BreadcrumbList') ? { breadcrumb: { '@id': url + '#breadcrumb' } } : {}),
        ...page,
      },
      ...data,
    ],
  };
};

/** Only for pages that show the same trail. */
export const crumbs = (items: [string, string][], path: string) => ({
  '@type': 'BreadcrumbList',
  '@id': SITE + path + '#breadcrumb',
  itemListElement: items.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + to })),
});

const holder = (p: Paper) => {
  if (p.type !== 'journal') return { '@type': 'Book', name: p.venue };
  const journal = { '@type': 'Periodical', name: p.venue };
  return p.volume ? { '@type': 'PublicationVolume', volumeNumber: p.volume, isPartOf: journal } : journal;
};

export const article = (p: Paper) => ({
  '@type': 'ScholarlyArticle',
  '@id': doiUrl(p.doi),
  headline: p.title,
  name: p.title,
  author: p.authors.map((a) => ({ '@type': 'Person', name: `${a.given} ${a.family}`.trim(), ...(a.self ? { '@id': ID } : {}) })),
  datePublished: String(p.year),
  isPartOf: holder(p),
  ...(p.pages ? { pagination: p.pages } : {}),
  ...(p.publisher ? { publisher: { '@type': 'Organization', name: p.publisher } } : {}),
  identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: p.doi },
  url: doiUrl(p.doi),
  sameAs: doiUrl(p.doi),
});
