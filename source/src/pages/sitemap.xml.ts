import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../lib/site';
import { updated } from '../lib/updated';

export const GET: APIRoute = async () => {
  const twins = (await getCollection('twins')).map((t) => `/twins/${t.id}/`).sort();
  const urls = ['/', '/twins/', ...twins, '/publications/', '/code/', '/about/'];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${updated(u)}</lastmod></url>`).join('\n')}\n</urlset>\n`,
  );
};
