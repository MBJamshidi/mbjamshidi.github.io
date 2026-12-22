import katex from 'katex';

/** Equations are typeset at build time and carry MathML for screen readers. */
export const math = (tex: string): string =>
  katex
    .renderToString(tex, {
      displayMode: true,
      throwOnError: true,
      strict: false,
      trust: (c) => c.command === '\\htmlClass',
      output: 'htmlAndMathml',
    })
    .replace('class="katex-display"', 'class="katex-display" tabindex="0" role="group" aria-label="Equation"');
