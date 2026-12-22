import { $, $$, emit, must, reduced, say } from './dom';

const root = document.documentElement;

function theme(): void {
  const button = must('#theme');
  const set = (t: string, store: boolean) => {
    root.dataset.theme = t;
    button.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    $('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#FFFFFF' : '#0A0F1A');
    if (store) {
      try {
        localStorage.setItem('page-theme', t);
      } catch {
        /* private mode: the choice lasts for this page only */
      }
    }
    emit('themechange');
  };
  set(root.dataset.theme ?? 'light', false);
  button.onclick = () => set(root.dataset.theme === 'light' ? 'dark' : 'light', true);
  // Keep other open tabs in step.
  addEventListener('storage', (e) => e.key === 'page-theme' && e.newValue && set(e.newValue, false));
}

function menu(): void {
  const button = must('#menu');
  const nav = must('#nav');
  const set = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  };
  button.onclick = () => set(button.getAttribute('aria-expanded') !== 'true');
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      set(false);
      button.focus();
    }
  });
  nav.addEventListener('click', (e) => (e.target as Element).closest('a') && set(false));
  // Close when focus moves on past the menu, so it never covers the focused element.
  nav.addEventListener('focusout', (e) => {
    const to = e.relatedTarget as Node | null;
    if (to && !nav.contains(to) && to !== button) set(false);
  });
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

function bibtex(): void {
  for (const b of $$<HTMLButtonElement>('[data-bib]')) {
    const label = b.innerHTML;
    b.onclick = async () => {
      const ok = await copy(must('#' + CSS.escape(b.dataset.bib!)).textContent ?? '');
      say(ok ? 'BibTeX copied' : 'Copy failed');
      b.textContent = ok ? 'Copied' : 'Copy failed';
      b.focus();
      setTimeout(() => (b.innerHTML = label), 1600);
    };
  }
}

/** Every looping animation has its own pause button. */
function motion(): void {
  window.__motion = {};
  for (const b of $$<HTMLButtonElement>('[data-motion]')) {
    const id = b.dataset.motion!;
    const set = (on: boolean) => {
      window.__motion[id] = on;
      b.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + b.dataset.name);
      b.dataset.on = String(on);
      must('span', b).textContent = on ? 'Pause' : 'Play';
      emit('motion', { id, on });
    };
    b.onclick = () => set(!window.__motion[id]);
    set(!reduced());
  }
}

export function shell(): void {
  root.classList.add('js');
  theme();
  menu();
  bibtex();
  motion();
}
