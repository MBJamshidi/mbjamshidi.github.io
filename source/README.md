# mbjamshidi.github.io

The research website of Mohammad (Behdad) Jamshidi. It is a static site: no server, no tracking, no cookies, and nothing loaded from other servers. It is built with [Astro](https://astro.build) and TypeScript.

## Run it

You need Node.js 22.12 or newer.

```sh
npm ci            # install the exact versions in package-lock.json
npm run dev       # work on the site at http://localhost:4321
npm run build     # check the content, then write the site to dist/
npm run serve     # open the built site at http://127.0.0.1:4321, with the 404 page working
```

## Add a paper

1. Run this with the DOI. It reads the record from Crossref and writes one file in `src/content/publications/`.

   ```sh
   npm run add-paper -- 10.3390/computation14090208
   ```

2. Open the new file. Check the title, the authors and the year. One author must have `self: true`.
3. Set `topics`. The allowed names are in `TOPICS` in `src/lib/site.ts`.
4. Optional lines:
   - `code: https://github.com/...` adds a Code link.
   - `featured: 1` puts the paper first in the home page selection. Renumber the others.
5. Run `npm run build`. It stops with a message if a DOI is repeated or a field is missing.

The counts, filters, BibTeX, `.bib` file and structured data all update by themselves. The date of the last check does not. After you run `npm run verify-metadata` and look up the citation count again, change `CHECKED` in `src/lib/site.ts`.

## Add or change a twin

Each twin is one file in `src/content/twins/`, and the file name becomes the address. Copy one that is close to what you want.

`status` decides the label, and the build enforces it:

| Status | Label on the site | Rule |
|---|---|---|
| `published` | Published twin | Needs a paper that describes a twin of this system |
| `related` | Concept scene, related papers | Needs a paper on part of it or something close |
| `concept` | Concept | Must have no paper |

`heading` is the large title on the page. `seo` holds the title and description that search engines show; keep both true and different from every other page. Add the page and today's date to `src/data/updated.yaml`.

A new twin also needs pictures: `public/art/{art}-{dark,light}-{720,1280}.webp`. Run `python art/squeeze.py` on them to make them lighter, and `python art/og.py` for its share picture.

## Search engines

- `src/data/updated.yaml` has the day each page last really changed. It feeds `sitemap.xml`. Change a date only when that page changed.
- `src/lib/schema.ts` writes the structured data. Say nothing there that the page does not show. The `links` tests check this.
- Names, role and profile links are at the top of `src/lib/site.ts`.

## Where things are

| Folder | Contents |
|---|---|
| `src/content` | Papers, twins and repositories, one YAML file each |
| `src/pages` | One file per page or kind of page |
| `src/components`, `src/layouts` | Parts shared between pages |
| `src/lib` | Links, labels, BibTeX, search, and the bridge and cable models |
| `src/client` | Browser scripts |
| `src/scenes` | The live 3D scenes |
| `src/styles` | `site.css` (design) and `pages.css` (inner pages) |
| `public` | Files copied as they are |
| `scripts` | Build and content tools |
| `art` | Scripts that made the pictures and the “three teachers” data |
| `tests` | Unit tests and browser tests |

## Font and colours

All text uses Calibri. Computers without it get Carlito, a free font with the same letter widths, from `public/assets/fonts`. Equations keep their own font. The stack is `--font` at the top of `src/styles/site.css`.

The page is white. The dark theme appears only after someone presses the button in the header.

## Test it

```sh
npm run check              # types
npm test                   # models, BibTeX, search, data
npx playwright install chromium
npm run build && npm run test:site
npm run test:site -- links # one browser suite
```

The browser suites are links, look, access, layout, keyboard, catalogue, demos, fallback, nogl, contrast and speed. Run them one at a time on a slow computer.

`npm run preview:files` writes `preview/`, a copy to open without a server. `preview/site.html` is the whole site in one file.

## Publish it

GitHub Pages serves the files at the top of the `main` branch. This project lives in `source`.

```sh
npm run build
npm run release    # copies dist to the top of the repository
```

Commit and push the result to `main`. The live site follows within a few minutes. `.nojekyll` tells GitHub to serve the files as they are.

The fonts, equation styles and 3D library are the work of others. See [THIRD-PARTY.md](THIRD-PARTY.md).
