// Bundles the browser scripts, styles and fonts into public/assets. Runs before every Astro build.
import fs from 'node:fs';
import esbuild from 'esbuild';

const OUT = 'public/assets';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT + '/fonts', { recursive: true });

await esbuild.build({
  entryPoints: ['site.ts', 'home.ts', 'bridge.ts', 'line.ts', 'scenes.js', 'line-scene.js'].map((f) => 'src/client/entries/' + f),
  outdir: OUT,
  bundle: true,
  minify: true,
  // Classic scripts, so the pages also work when opened from a folder.
  format: 'iife',
  target: ['es2022', 'chrome111', 'firefox115', 'safari16.4'],
  legalComments: 'none',
});

const face = (family, weight, file, style = 'normal') =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;src:url(fonts/${file}) format("woff2")}`;

// Carlito has the same letter widths as Calibri. Browsers use Calibri where it is installed and fetch Carlito elsewhere.
// The other sets download only on pages that need them, for names such as Zdeněk and for Greek letters.
const RANGE = {
  latin: 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+100-130,U+132-151,U+154-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  greek: 'U+370-3FF',
};
const text = [400, 700].flatMap((weight) =>
  Object.entries(RANGE).map(([set, range]) => {
    const out = `carlito-${set}-${weight}.woff2`;
    fs.copyFileSync(`node_modules/@fontsource/carlito/files/carlito-${set}-${weight}-normal.woff2`, `${OUT}/fonts/${out}`);
    return face('Carlito', weight, out).replace('}', `;unicode-range:${range}}`);
  }),
);

// Arial scaled to Carlito's size. It shows for the moment Carlito is loading, so the text does not move when it arrives.
const wait = [[400, 92.8, 102.6, 28.9], [700, 87.6, 108.7, 30.7]]
  .map(([w, size, up, down]) => `@font-face{font-family:"Carlito Wait";font-weight:${w};src:local("Arial"),local("Liberation Sans");size-adjust:${size}%;ascent-override:${up}%;descent-override:${down}%;line-gap-override:0%}`)
  .join('');

const css = fs.readFileSync('src/styles/site.css', 'utf8') + fs.readFileSync('src/styles/pages.css', 'utf8');
const min = async (code) => (await esbuild.transform(code, { loader: 'css', minify: true, target: ['chrome111', 'firefox115', 'safari16.4'] })).code;
fs.writeFileSync(OUT + '/site.css', text.join('') + wait + (await min(css)));

// Equation styles, with only the font files the equations use.
const used = ['Main-Regular', 'Main-Bold', 'Math-Italic', 'Caligraphic-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular'];
const katex = fs.readFileSync('node_modules/katex/dist/katex.min.css', 'utf8').replace(/@font-face\{[^}]*\}/g, '');
const kfaces = used.map((k) => {
  fs.copyFileSync(`node_modules/katex/dist/fonts/KaTeX_${k}.woff2`, `${OUT}/fonts/KaTeX_${k}.woff2`);
  return face('KaTeX_' + k.split('-')[0], k.endsWith('Bold') ? 700 : 400, `KaTeX_${k}.woff2`, k.endsWith('Italic') ? 'italic' : 'normal');
});
fs.writeFileSync(OUT + '/katex.css', kfaces.join('') + katex);
console.log('Bundled', fs.readdirSync(OUT).join(' '));
