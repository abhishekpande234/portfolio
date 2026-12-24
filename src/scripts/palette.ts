// Go to anything, and the colour themes.
import { $, esc, isMac, root } from './util';
import { files, go, headings, icon } from './pages';
import { debug, journeys } from './debug';
import { demo, toggleSide } from './side';
import { togglePanel } from './terminal';
import { arm } from './spider';
import { demos } from '../data/editor';

type Item = { t: string; note: string; html?: string; run: () => void };
const themes: [string, string, string][] = [['dark', 'Dark', '#181818'], ['light', 'Light', '#f8f8f8'], ['neighbour', 'Friendly neighbourhood', '#0b1730']];
const theme = () => root.dataset.theme ?? 'dark';
export function setTheme(id: string, save = true) {
  const [, name, chrome] = themes.find(([k]) => k === id) ?? themes[0];
  root.dataset.theme = id;
  $('.theme-name').textContent = name;
  $<HTMLMetaElement>('meta[name=theme-color]').content = chrome;
  if (save) try { localStorage.setItem('editor-theme', id); } catch {}
  return name;
}
export const nextTheme = () => setTheme(themes[(themes.findIndex(([id]) => id === theme()) + 1) % themes.length][0]);

const box = $<HTMLDialogElement>('.palette'), q = $<HTMLInputElement>('#q'), list = $('ul', box), key = isMac ? '⌘' : 'Ctrl+';
let items: Item[] = [], shown: Item[] = [], pick = 0;
const everything = (): Item[] => [
  ...files.map((f) => ({ html: icon(f), t: f.name, note: f.what, run: () => void go(f.href) })),
  { t: 'Colour theme', note: 'Command', run: () => ask('theme') },
  { t: 'Toggle terminal', note: 'Ctrl+`', run: togglePanel },
  { t: 'Toggle side bar', note: `${key}B`, run: toggleSide },
  { t: 'Shoot a web', note: 'Command', run: () => arm(true) },
  ...journeys.flatMap((j) => j.routes.map((r, i) => ({ t: `Debug: ${r.name}`, note: `${j.file}.md`, run: () => void debug(j.key, i) }))),
  ...demos.map((d, i) => ({ t: `Demo: ${d.name}`, note: 'Live demo', run: () => void demo(i) })),
];
export function ask(kind?: 'theme') {
  items = kind ? themes.map(([id, t]) => ({ t, note: id === theme() ? 'Current' : '', run: () => void setTheme(id) })) : everything();
  q.value = '';
  q.placeholder = kind ? 'Choose a colour theme' : 'Type a page, a section or a command';
  if (!box.open) box.showModal();
  filter();
  if (kind && matchMedia('(pointer: coarse)').matches) list.focus(); else q.focus();
  if (kind) return;
  const mine = items;
  headings().then((hs) => { if (items !== mine) return; items = [...mine, ...hs.map((h) => ({ t: h.text, note: h.file.name, run: () => void go(`${h.file.href}#${h.id}`) }))]; if (q.value) filter(); }, () => {});
}
function filter() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  shown = items.filter((i) => words.every((w) => `${i.t} ${i.note}`.toLowerCase().includes(w))).slice(0, 40);
  pick = 0;
  paint();
}
function paint() {
  list.innerHTML = shown.length ? shown.map((i, k) => `<li role="option" id="q-${k}" aria-selected="${k === pick}" data-k="${k}">${i.html ?? ''}<span>${esc(i.t)}</span><small>${esc(i.note)}</small></li>`).join('') : '<li>No match. Try “stet”, “theme” or “debug”.</li>';
  if (shown.length) q.setAttribute('aria-activedescendant', `q-${pick}`); else q.removeAttribute('aria-activedescendant');
  list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}
const choose = (k: number) => { const i = shown[k]; if (i) { box.close(); i.run(); } };
q.addEventListener('input', filter);
q.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % (shown.length || 1); paint(); }
  if (e.key === 'Enter') { e.preventDefault(); choose(pick); }
});
list.tabIndex = -1;
list.addEventListener('click', (e) => { const k = (e.target as Element).closest<HTMLElement>('[data-k]')?.dataset.k; if (k) choose(+k); });
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
$('.center kbd').textContent = `${key}K`;
