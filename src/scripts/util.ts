export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Phones, upright or on their side. The same query is in styles/editor.css. */
export const compact = matchMedia('(max-width: 640px), (max-height: 480px)');
export const root = document.documentElement;
export const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
export const NS = 'http://www.w3.org/2000/svg';

/** Modules tell each other things through events on the document: `page` (another file is showing), `debug` and `side`. */
export const tell = (name: 'page' | 'debug' | 'side') => document.dispatchEvent(new Event(name));

let timer = 0;
export function toast(text: string) {
  const t = $('.toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => { t.hidden = true; }, 4200);
}
