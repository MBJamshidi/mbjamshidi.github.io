# Third-party work in this site

| What | Used for | Licence |
|---|---|---|
| [Carlito](https://github.com/googlefonts/carlito) | All text, where Calibri is not installed | SIL Open Font License 1.1, `public/licences/carlito.txt` |
| [KaTeX](https://katex.org/) styles and fonts | Equations | MIT, `public/licences/katex.txt` |
| [three.js](https://threejs.org/) | 3D scenes | MIT, `public/licences/three.txt` |

Calibri is a Microsoft font. The site names it in its styles but does not contain or distribute it.

The fonts and scripts are served from this site. Nothing is loaded from another server.

The scenes were modelled and rendered in Blender from the scripts in `art/blender`. They use no stock models, photographs, textures or patient data.

Build tools (Astro, esbuild, TypeScript, Vitest, Playwright, axe-core) are listed in `package.json` and are not part of the published site.
