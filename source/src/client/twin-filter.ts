import { $, $$, must, readParams, say, writeParams } from './dom';

/** Field and evidence filters on the twins catalogue. */
export function twinFilter(): void {
  const grid = $('#catalogue');
  if (!grid) return;
  const cards = $$('.tc', grid);
  const groups = (['field', 'evidence'] as const).map((name) => ({ name, buttons: $$<HTMLButtonElement>(`[data-filter=${name}]`) }));
  const state: Record<string, string> = { field: '', evidence: '' };
  const count = must('#twin-count');
  const none = must('#twin-none');

  const apply = (announce: boolean) => {
    let n = 0;
    for (const c of cards) {
      const ok =
        (!state.field || c.dataset.field === state.field) && (!state.evidence || c.dataset.evidence!.split(' ').includes(state.evidence));
      c.hidden = !ok;
      if (ok) n++;
    }
    for (const g of groups) for (const b of g.buttons) b.setAttribute('aria-pressed', String(b.dataset.value === state[g.name]));
    const text = n === cards.length ? `${n} twins` : `${n} of ${cards.length} twins`;
    count.textContent = text;
    none.hidden = n > 0;
    writeParams(state);
    if (announce) say(text + ' shown');
  };

  const p = readParams();
  for (const g of groups) {
    const v = p.get(g.name) ?? '';
    if (g.buttons.some((b) => b.dataset.value === v)) state[g.name] = v;
    for (const b of g.buttons) {
      b.onclick = () => {
        state[g.name] = b.dataset.value!;
        apply(true);
      };
    }
  }
  must<HTMLButtonElement>('#twin-none button').onclick = () => {
    state.field = state.evidence = '';
    apply(true);
    groups[0]!.buttons[0]!.focus();
  };
  apply(false);
}
