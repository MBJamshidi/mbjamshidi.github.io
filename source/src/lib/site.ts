export const NAME = 'Mohammad (Behdad) Jamshidi';
/** The same name without brackets, as printed on many of the papers. Used in page titles. */
export const PLAIN_NAME = 'Mohammad Behdad Jamshidi';
/** Other forms of the name. Each one is also written out on the About page. */
export const ALIASES = [PLAIN_NAME, 'Behdad Jamshidi'];
export const ROLE = 'Digital Twin Tech Lead';
export const SITE = 'https://mbjamshidi.github.io';

export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/mohammad-behdad-jamshidi-a0b45a71/',
  scholar: 'https://scholar.google.com/citations?user=mtFk6hUAAAAJ&hl=en',
  orcid: 'https://orcid.org/0000-0002-5312-6497',
  ieee: 'https://ieeexplore.ieee.org/author/37086283173',
  github: 'https://github.com/MBJamshidi',
  huggingface: 'https://huggingface.co/MBJamshidi',
  thesis: 'https://hdl.handle.net/10453/194714',
} as const;

/** His own profile pages, as listed in the footer and in the structured data. */
export const PROFILES = [
  [LINKS.scholar, 'Google Scholar'],
  [LINKS.orcid, 'ORCID'],
  [LINKS.ieee, 'IEEE Xplore'],
  [LINKS.linkedin, 'LinkedIn'],
  [LINKS.github, 'GitHub'],
  [LINKS.huggingface, 'Hugging Face'],
] as const;

/** When the DOIs, the citation count and the licences were last checked. Shown on the pages. */
export const CHECKED = 'December 2026';

/** Attributes for links that leave the site. */
export const ext = { target: '_blank', rel: 'noopener' } as const;

export const FIELDS = {
  life: {
    title: 'Life and medicine',
    text: 'Living systems rarely let you measure the thing you care about. A twin works it out from what you can.',
  },
  energy: {
    title: 'Energy and power',
    text: 'From one cable to a whole network, the same question returns: what is happening where nobody can measure?',
  },
  robots: { title: 'Robots and machines', text: 'Machines change as they work. A twin notices before they fail.' },
  sea: { title: 'Structures and sea', text: 'Damage starts where nobody can see it, inside the concrete and below the waterline.' },
} as const;

export const METHODS = {
  pai: 'Physics AI',
  pinn: 'PINN',
  hinn: 'Human-informed',
  iot: 'IoT',
  iiot: 'IIoT',
  iobnt: 'IoBNT',
} as const;

export const STATUS = {
  published: { cls: 'pub', label: 'Published twin', text: 'A paper describes a twin of this system.' },
  related: {
    cls: 'rel',
    label: 'Concept scene, related papers',
    text: 'The scene is an idea. The papers cover parts of it or something close to it.',
  },
  concept: { cls: 'con', label: 'Concept', text: 'An idea only, with no paper behind it.' },
} as const;

export const TOPICS = [
  'Digital twins',
  'Physics-informed AI',
  'Human-centred AI',
  'Medicine and health',
  'Biology and bio-nano',
  'Energy and power',
  'Machines and materials',
  'Microwave and wireless',
  'Computing and signals',
  'Finance',
] as const;

export const TYPES = { journal: 'Journal article', conference: 'Conference paper', chapter: 'Book chapter' } as const;

/** Pages where something is calculated while you watch. The tumour scene is only an animation. */
export const runs = (t: { demo?: string | undefined; live?: string | undefined }): boolean => Boolean(t.demo) || t.live === 'reactor' || t.live === 'motor';

export const doiUrl = (doi: string): string => 'https://doi.org/' + doi;
/** Stable anchor for one paper, used in links such as /publications/#jamshidi2026human. */
export const paperUrl = (key: string): string => `/publications/#${key}`;
