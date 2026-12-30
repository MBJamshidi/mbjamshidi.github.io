import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { FIELDS, METHODS, TOPICS } from './lib/site';

const doi = z.string().regex(/^10\.\d{4,9}\/\S+$/, 'A DOI starts with 10. and has no https://');

const publications = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/publications' }),
  schema: z.strictObject({
    title: z.string().min(1),
    // Every author, in order. Mark Mohammad (Behdad) Jamshidi with self: true.
    authors: z
      .array(z.strictObject({ given: z.string(), family: z.string().min(1), self: z.literal(true).optional() }))
      .refine((a) => a.filter((x) => x.self).length === 1, 'Exactly one author needs self: true'),
    venue: z.string().min(1),
    series: z.string().optional(),
    publisher: z.string().optional(),
    year: z.number().int(),
    online: z.number().int().optional(),
    type: z.enum(['journal', 'conference', 'chapter']),
    volume: z.string().optional(),
    number: z.string().optional(),
    pages: z.string().optional(),
    doi,
    key: z.string().regex(/^[a-z0-9]+$/),
    topics: z.array(z.enum(TOPICS)).min(1),
    code: z.url().optional(),
    // Position in the home page selection.
    featured: z.number().int().optional(),
  }),
});

const twins = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/twins' }),
  schema: z
    .strictObject({
      title: z.string(),
      // The main heading on the twin's own page.
      heading: z.string(),
      // What a search engine shows. The site name is added to the title.
      seo: z.strictObject({ title: z.string().max(60), description: z.string().min(70).max(200) }),
      field: z.enum(Object.keys(FIELDS) as [keyof typeof FIELDS]),
      order: z.number(),
      status: z.enum(['published', 'related', 'concept']),
      // A computed demonstration on the page itself, or a "Run live" scene.
      demo: z.enum(['bridge', 'line']).optional(),
      live: z.enum(['tissue', 'reactor', 'motor']).optional(),
      home: z.boolean().default(true),
      width: z.string().default('w5'),
      art: z.string(),
      alt: z.string(),
      card: z.string(),
      lead: z.string(),
      note: z.string().optional(),
      methods: z.array(z.enum(Object.keys(METHODS) as [keyof typeof METHODS])),
      papers: z.array(z.strictObject({ doi, label: z.string() })),
      pins: z.array(z.strictObject({ text: z.string(), x: z.number(), y: z.number(), kind: z.enum(['m', 't', 'x']).optional() })),
      observes: z.array(z.string()),
      physics: z.array(z.union([z.strictObject({ text: z.string() }), z.strictObject({ eq: z.string() })])),
      infers: z.array(z.string()),
      limits: z.array(z.string()),
      code: z.array(z.strictObject({ label: z.string(), url: z.url(), licence: z.string() })).default([]),
    })
    .refine(
      (t) => (t.status === 'concept' ? !t.papers.length : t.papers.length > 0),
      'Published and related twins need a paper. Concepts must have none.',
    ),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: z.strictObject({
    title: z.string(),
    repo: z.url(),
    kind: z.enum(['code', 'teaching', 'demo', 'dataset']),
    // As stated in the repository. Never assume one.
    licence: z.string(),
    language: z.string().optional(),
    order: z.number(),
    description: z.string(),
    paper: doi.optional(),
    twin: reference('twins').optional(),
  }),
});

export const collections = { publications, twins, projects };
