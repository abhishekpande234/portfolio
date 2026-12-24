// Files, tabs and moving between pages. Every file is a real page. Inside the editor we fetch its article and
// keep it, so a half-finished drawing or a paused film is still there when you come back to the tab.
import { $, $$, calm, esc, root, tell } from './util';
import { start } from './demos';

export type File = { id: string; href: string; name: string; dir: string; icon: string; lang: string; what: string };
export type Block = { file: File; n: number; text: string };
type Fetched = { article: HTMLElement; title: string; blocks: Block[] };

export const files: File[] = $$<HTMLAnchorElement>('.explorer a[data-file]').map((a) => ({
  id: a.dataset.file!, href: a.pathname, name: a.textContent!.trim(), dir: a.dataset.dir ?? '', icon: a.dataset.icon!, lang: a.dataset.lang!, what: a.title,
}));
export const file = (id: string) => files.find((f) => f.id === id);
export const scroller = $('.scroller');
export const article = () => $('.doc:not([hidden])', scroller);
export const icon = (f: File) => `<span class="ic ${f.icon}"></span>`;
export let active = article().dataset.file!;

/* ---------- What a page says, for Search and the skill references ---------- */
const readable = (a: ParentNode) => $$('h1, h2, h3, p, li, td, .step, [data-box]', a).filter((e) => e.matches('[data-box]') || !(e.closest('.demo') || e.querySelector('p, li')));
const textOf = (e: HTMLElement) => (e.matches('.step') ? `${e.dataset.name}. ${e.dataset.text}` : e.matches('[data-box]') ? `${e.textContent}. ${e.dataset.what}` : e.textContent!).replace(/\s*\(opens in a new tab\)/g, '').replace(/\s+/g, ' ').trim();
const read = (f: File, a: ParentNode): Block[] => (f.id === 'skills' ? [] : readable(a).map((e, n) => ({ file: f, n, text: textOf(e) })).filter((b) => b.text));

const got = new Map<string, Promise<Fetched>>();
const here = file(active);
if (here) got.set(active, Promise.resolve({ article: article(), title: document.title, blocks: read(here, article()) }));
function get(f: File): Promise<Fetched> {
  let p = got.get(f.id);
  if (!p) {
    p = fetch(f.href).then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      const d = new DOMParser().parseFromString(await r.text(), 'text/html');
      const a = document.adoptNode($('.doc', d));
      return { article: a, title: d.title, blocks: read(f, a) };
    });
    p.catch(() => got.delete(f.id)); // a dropped connection must not stick
    got.set(f.id, p);
  }
  return p;
}
/** Everything written on the site. Loaded the first time someone searches. */
export const everything = async () => (await Promise.all(files.map(get))).flatMap((p) => p.blocks);
export const headings = async () => (await Promise.all(files.map(async (f) => $$('h2[id]', (await get(f)).article).map((h) => ({ file: f, id: h.id, text: h.textContent! }))))).flat();
/** Warm the page behind a link before it is pressed. */
export const warm = (f: File) => { void get(f).catch(() => {}); };

/* ---------- Tabs ---------- */
let open: string[] = here ? [active] : [];
function drawTabs() {
  $('.tabs').innerHTML = open.map((id) => {
    const f = file(id)!;
    return `<div class="tab" ${id === active ? 'data-on' : ''}><a href="${f.href}" ${id === active ? 'aria-current="page"' : ''}>${icon(f)}${esc(f.name)}</a><button type="button" class="x" data-close="${id}" aria-label="Close ${esc(f.name)}">&times;</button></div>`;
  }).join('');
  const tab = $('.tab[data-on]'), bar = $('.tabs');
  if (tab) bar.scrollLeft = Math.max(0, Math.min(tab.offsetLeft - 8, tab.offsetLeft + tab.offsetWidth - bar.clientWidth + 8));
}
export function close(id: string) {
  const i = open.indexOf(id);
  open = open.filter((x) => x !== id);
  if (id === active) void go(file(open[Math.min(i, open.length - 1)] ?? files[0].id)!.href);
  else drawTabs();
}

/* ---------- Moving around ---------- */
const scrolls = new Map<string, number>();
export function jump(el: Element, soft = true, gap = 32) {
  scroller.scrollTo({ top: el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - gap, behavior: calm || !soft ? 'auto' : 'smooth' });
}
const byId = (id: string) => (id ? article().querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null);
const parse = (href: string) => { const u = new URL(href, location.href); return { f: files.find((x) => x.href === u.pathname), id: decodeURIComponent(u.hash.slice(1)), u }; };
let turn = 0;

/** Shows a page. Resolves to false when something newer won or the page could not be opened. */
async function show(f: File, fresh: boolean): Promise<boolean> {
  const mine = ++turn;
  if (f.id === active) return true;
  let page: Fetched;
  try { page = await get(f); } catch { location.href = f.href; return false; }
  if (mine !== turn) return false;
  scrolls.set(active, scroller.scrollTop);
  $$<HTMLVideoElement>('video', scroller).forEach((v) => v.pause()); // a hidden film must not keep talking
  article().hidden = true;
  if (!page.article.isConnected) scroller.append(page.article);
  page.article.hidden = false;
  page.article.classList.toggle('fresh', fresh);
  active = f.id;
  if (!open.includes(f.id)) open.push(f.id);
  document.title = page.title;
  $<HTMLLinkElement>('link[rel=canonical]').href = new URL(f.href, $<HTMLLinkElement>('link[rel=canonical]').href).href;
  $('#said').textContent = `${f.name} opened`;
  $$('.explorer a[data-file]').forEach((a) => (a.dataset.file === f.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  drawTabs();
  start(page.article);
  tell('page');
  return true;
}

/** Opens an address of this site in the editor. `then` finds the thing to scroll to, when it is not a #heading. */
export async function go(href: string, then?: (a: HTMLElement) => Element | null | undefined): Promise<boolean> {
  const { f, id, u } = parse(href);
  if (!f) { location.href = href; return false; }
  const change = f.id !== active, seen = open.includes(f.id);
  if (!(await show(f, !seen))) return false;
  if (u.pathname + u.hash !== location.pathname + location.hash) history.pushState(null, '', u.pathname + u.hash);
  const el = then?.(article()) ?? byId(id);
  if (el) jump(el, !change);
  else scroller.scrollTop = change && seen ? scrolls.get(f.id) ?? 0 : 0;
  return true;
}
/** Goes to one sentence, and flashes it. */
export async function reveal(b: Block) {
  if (!(await go(b.file.href, (a) => readable(a)[b.n]))) return;
  readable(article())[b.n]?.animate([{ background: 'var(--find)' }, { background: 'transparent' }], 1800);
}

addEventListener('popstate', async () => {
  const { f, id } = parse(location.href);
  if (!f) return location.reload();
  if (!(await show(f, false))) return;
  const el = byId(id);
  if (el) jump(el, false); else scroller.scrollTop = scrolls.get(f.id) ?? 0;
});
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.origin !== location.origin || !parse(a.href).f || a.matches('.skip')) return;
  e.preventDefault();
  root.classList.remove('drawer');
  tell('side');
  void go(a.href);
});
document.addEventListener('pointerover', (e) => {
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/"]');
  const f = a && !a.target && parse(a.href).f;
  if (f && e.pointerType === 'mouse') warm(f);
});

/* ---------- First page ---------- */
export function begin() {
  drawTabs();
  start(article());
  // Version 1 kept these on the home page. Its links still work.
  const moved = location.pathname === '/' && ({ '#experience': '/experience/', '#skills': '/skills/' } as Record<string, string>)[location.hash];
  if (moved) return location.replace(moved);
  const el = byId(decodeURIComponent(location.hash.slice(1)));
  if (el) jump(el, false);
}
