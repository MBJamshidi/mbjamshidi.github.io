// Small line drawings. Each shows how a method works, using the same line language as the rest of the site:
// solid amber for measurements, dashed cyan for the model, dotted violet for people.

type Point = [number, number];

/** A small layered network. */
export const net = (cx: number, cy: number, L: number[], dx: number, dy: number, cls = ''): string => {
  const P = L.map((n, i) => [...Array(n)].map((_, j): Point => [cx + i * dx, cy + (j - (n - 1) / 2) * dy]));
  return `<g class="net ${cls}"><path d="${P.slice(1)
    .map((B, i) => P[i]!.map((a) => B.map((b) => `M${a}L${b}`).join('')).join(''))
    .join(
      '',
    )}"/>${P.map((l, i) => l.map((a) => `<circle cx="${a[0]}" cy="${a[1]}" r="5" class="${i ? '' : 'in'}"/>`).join('')).join('')}</g>`;
};

export const MOTIFS = {
  pai: '<path class="am" d="M40 34C90 34 96 70 128 78"/><path class="vx" d="M40 150C90 150 96 110 128 102"/><path class="cy" d="M190 90H262"/><circle class="orb" cx="160" cy="90" r="33"/><text x="160" y="87" text-anchor="middle" class="big">twin</text><path class="wave" d="M136 98q6-9 12 0t12 0 12 0 12 0"/><rect class="am f" x="14" y="22" width="26" height="24" rx="4"/><path class="k" d="M19 38l5-7 5 5 6-9"/><circle class="vf" cx="27" cy="142" r="7"/><path class="vf" d="M13 163c0-18 28-18 28 0z"/><path class="tx" d="M160 20v26"/><text x="160" y="12" text-anchor="middle">laws of physics</text><text x="50" y="26">data</text><text x="50" y="170">people</text><text x="292" y="80" text-anchor="end">prediction</text>',
  pinn:
    net(34, 84, [2, 5, 5, 1], 44, 27) +
    '<path class="cy" d="M172 84H206"/><rect class="box" x="206" y="62" width="82" height="44" rx="6"/><text x="247" y="81" text-anchor="middle" class="big">∂u/∂t + N[u]</text><text x="247" y="97" text-anchor="middle">residual loss</text><path class="cy" d="M247 106V166H34V120"/><path class="ah" d="M29 128l5-9 5 9"/><text x="140" y="160" text-anchor="middle">residual guides optimization</text><text x="18" y="50">x, t</text>',
  hinn:
    net(150, 90, [2, 4, 4, 1], 38, 28) +
    '<circle class="vf" cx="36" cy="66" r="13"/><path class="vf" d="M10 108c0-36 52-36 52 0z"/><path class="vx" d="M66 90H92"/><path class="dial0" d="M92 104a22 22 0 1 1 36 0"/><path class="dial" d="M92 104a22 22 0 0 1 18-34.500"/><path class="nd" d="M110 91L102 74"/><text x="110" y="128" text-anchor="middle">trust</text><text x="36" y="128" text-anchor="middle">expert</text><path class="cy" d="M264 90H290"/><text x="207" y="164" text-anchor="middle">guidance is weighed, then learned</text>',
  iot:
    ([
      [36, 36],
      [26, 92],
      [40, 148],
      [92, 22],
      [96, 162],
    ] satisfies Point[])
      .map(
        ([x, y]) =>
          `<path class="am" d="M${x} ${y}L132 90"/><circle class="am f" cx="${x}" cy="${y}" r="8"/><path class="arc" d="M${x - 13} ${y - 9}a16 16 0 0 1 26 0"/>`,
      )
      .join('') +
    '<rect class="box" x="118" y="70" width="42" height="40" rx="6"/><path class="arc" d="M128 62a16 16 0 0 1 22 0M122 55a25 25 0 0 1 34 0"/><path class="cy" d="M160 90H208"/><path class="cloud" d="M222 112h50a17 17 0 0 0 3-34 25 25 0 0 0-48-6 20 20 0 0 0-5 40z"/><text x="154" y="128" text-anchor="middle">gateway</text><text x="248" y="132" text-anchor="middle">twin</text>',
  iiot:
    '<path class="bus" d="M16 96H284"/>' +
    [20, 50, 80, 110, 140, 170, 200, 230, 260].map((x) => `<path class="tick" d="M${x + 4} 91v10"/>`).join('') +
    '<path class="am" d="M52 74V96M128 74V96M204 74V96"/><circle class="ma" cx="52" cy="52" r="20"/><path class="ma" d="M52 40v24M40 52h24"/><path class="ma" d="M108 72h40M116 72V50l22-16 10 8M138 34l-8-8"/><path class="ma" d="M182 62h46M186 62a6 6 0 1 0 .1 0M205 62a6 6 0 1 0 .1 0M224 62a6 6 0 1 0 .1 0M192 50h22v-14h-22z"/><rect class="box" x="96" y="122" width="108" height="38" rx="6"/><text x="150" y="146" text-anchor="middle" class="big">edge twin</text><path class="cy" d="M150 122V98"/><text x="284" y="116" text-anchor="end">synced bus</text>',
  iobnt:
    '<ellipse class="cell" cx="46" cy="90" rx="34" ry="44"/><circle class="cell2" cx="42" cy="96" r="13"/>' +
    [
      [88, 66],
      [98, 84],
      [90, 104],
      [110, 72],
      [114, 96],
      [104, 112],
      [126, 84],
      [130, 104],
    ]
      .map(([x, y]) => `<circle class="am f" cx="${x}" cy="${y}" r="3.600"/>`)
      .join('') +
    '<path class="box" d="M150 68l20-11 20 11v24l-20 11-20-11z"/><circle class="am f" cx="170" cy="80" r="6"/><path class="am" d="M150 72l-8-5M150 88l-8 5M170 57v-9"/><path class="cy" d="M190 80H226"/><rect class="box" x="226" y="58" width="26" height="44" rx="5"/><path class="arc" d="M260 66a20 20 0 0 1 0 28M268 58a32 32 0 0 1 0 44"/><text x="46" y="152" text-anchor="middle">cell</text><text x="110" y="134" text-anchor="middle">molecules</text><text x="170" y="122" text-anchor="middle">nanosensor</text><text x="246" y="122" text-anchor="middle">internet</text>',
} as const;


// Purely explanatory data-flow markers; every animation can be paused.
export const METHOD_SIGNALS = {
  pai: "<circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M40 34C90 34 96 70 128 78');animation-delay:-0.00s\"/><circle class=\"method-sig expert\" r=\"3.7\" style=\"offset-path:path('M40 150C90 150 96 110 128 102');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M190 90H262');animation-delay:-1.70s\"/>",
  pinn: "<circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M34 70.5L78 84L122 57L166 84');animation-delay:-0.00s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M172 84H206');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M247 106V166H34V120');animation-delay:-1.70s\"/>",
  hinn: "<circle class=\"method-sig expert\" r=\"3.7\" style=\"offset-path:path('M66 90H92');animation-delay:-0.00s\"/><circle class=\"method-sig expert\" r=\"3.7\" style=\"offset-path:path('M110 91L150 76L188 90');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M188 90L226 76L264 90H290');animation-delay:-1.70s\"/>",
  iot: "<circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M36 36L132 90');animation-delay:-0.00s\"/><circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M40 148L132 90');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M160 90H208L240 90');animation-delay:-1.70s\"/>",
  iiot: "<circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M52 74V96H150');animation-delay:-0.00s\"/><circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M204 74V96H150');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M150 98V122');animation-delay:-1.70s\"/>",
  iobnt: "<circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M76 76Q108 58 144 74');animation-delay:-0.00s\"/><circle class=\"method-sig measured\" r=\"3.7\" style=\"offset-path:path('M76 102Q108 117 144 88');animation-delay:-0.85s\"/><circle class=\"method-sig twin\" r=\"3.7\" style=\"offset-path:path('M190 80H226');animation-delay:-1.70s\"/>",
} as const;
