import type { APIRoute } from 'astro';
import { bibtex } from '../lib/bibtex';
import { allPapers } from '../lib/publications';

export const GET: APIRoute = async () => new Response((await allPapers()).map(bibtex).join('\n\n') + '\n');
