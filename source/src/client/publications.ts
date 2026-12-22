import { fold, matches } from '../lib/search';
import { $, $$, must, readParams, say, writeParams } from './dom';

/** Search, filters and BibTeX export for the publication list. The list itself is plain HTML. */
export function publications(): void {
  const form = $<HTMLFormElement>('#pub-filter');
  if (!form) return;
  const q = must<HTMLInputElement>('#q');
  const selects = ['year', 'topic', 'type'].map((k) => must<HTMLSelectElement>('#f-' + k));
  const items = $$<HTMLLIElement>('#pubs > li').map((li) => ({
    li,
    text: fold(li.dataset.text!),
    year: li.dataset.year!,
    topic: li.dataset.topic!.split('|'),
    type: li.dataset.type!,
  }));
  const count = must('#pub-count');
  const none = must('#pub-none');
  const save = must<HTMLButtonElement>('#pub-export');
  const reset = must<HTMLButtonElement>('#pub-reset');
  let shown = items;
  let timer = 0;

  const apply = (announce: boolean) => {
    const [year, topic, type] = selects.map((s) => s.value) as [string, string, string];
    shown = items.filter(
      (i) => (!year || i.year === year) && (!topic || i.topic.includes(topic)) && (!type || i.type === type) && matches(i.text, q.value),
    );
    const on = new Set(shown);
    for (const i of items) i.li.hidden = !on.has(i);
    const text = shown.length === items.length ? `${items.length} publications` : `${shown.length} of ${items.length} publications`;
    count.textContent = text;
    none.hidden = shown.length > 0;
    save.disabled = !shown.length;
    save.textContent = shown.length === items.length ? 'Download all as .bib' : `Download these ${shown.length} as .bib`;
    reset.hidden = !(q.value || year || topic || type);
    writeParams({ q: q.value.trim(), year, topic, type });
    clearTimeout(timer);
    // Wait for typing to pause before a screen reader announces the count.
    if (announce) timer = window.setTimeout(() => say(text + ' shown'), 500);
  };

  const p = readParams();
  q.value = p.get('q') ?? '';
  for (const s of selects) {
    const v = p.get(s.name) ?? '';
    if ([...s.options].some((o) => o.value === v)) s.value = v;
    s.onchange = () => apply(true);
  }
  q.oninput = () => apply(true);
  form.onsubmit = (e) => e.preventDefault();
  const clear = () => {
    q.value = '';
    selects.forEach((s) => (s.value = ''));
    apply(true);
    q.focus();
  };
  reset.onclick = clear;
  must<HTMLButtonElement>('#pub-none button').onclick = clear;

  save.onclick = () => {
    const bib = shown.map((i) => must('pre', i.li).textContent!.trim()).join('\n\n') + '\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bib], { type: 'application/x-bibtex' }));
    a.download = shown.length === items.length ? 'jamshidi-publications.bib' : `jamshidi-publications-${shown.length}.bib`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    say(`${shown.length} BibTeX entries downloaded`);
  };
  apply(false);
  // A link to one paper should work even if a filter would hide it.
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) target.scrollIntoView({ behavior: 'instant' });
}
