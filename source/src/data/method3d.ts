import diagrams from './method-3d.json';

type Kind = 'pai' | 'pinn' | 'hinn' | 'iot' | 'iiot' | 'iobnt';

/** A real rendered 3-D illustration, with projected animation paths. */
const picture = (id: string, x: number, y: number, width: number, height: number) =>
  ['light', 'dark'].map((theme) => `<image class="method-picture ${theme[0]}" href="/art/method-${id}-${theme}.webp" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/>`).join('');

export const methodArt = (id: Kind): string => {
  const d = diagrams[id];
  const paths = d.paths.map((p, i) => `<circle class="method-sig ${p.kind}" r="3.1" style="offset-path:path('${p.d}');animation-delay:-${(i * .85).toFixed(2)}s"/>`).join('');
  const labels = d.labels.map((p) => `<text class="method-label" x="${p.x}" y="${p.y}" text-anchor="middle">${p.text}</text>`).join('');
  return picture(id, 0, 0, 300, 180) + paths + labels;
};

export const networkArt = (): string => picture('network', 18, 0, 164, 110);
