// The activity bar and the side bar. On a phone the side bar is a drawer.
import { $, $$, compact, esc, root } from './util';
import { active, article, everything, file, files, go, icon, reveal, type Block } from './pages';
import { matches, snippet, type Hit } from './find';
import { debug, journeys, run, type Key } from './debug';
import { demos } from '../data/editor';
import { experience } from '../site';

const side = $('.side'), explorer = $('.explorer'), box = $('.view');
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
let view = 'explorer', term = '', hits: Hit[] = [], words: Block[] | null = null;
const play = '<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.500v13l11-6.500z"/></svg>';

const views: Record<string, () => string> = {
  search: () => `<h2>Search</h2><input id="find" type="search" placeholder="Try offline, Kotlin or undo" aria-label="Search the portfolio" enterkeyhint="search" autocomplete="off" value="${esc(term)}"><div class="found" aria-live="polite"></div>`,
  git: () => `<h2>Experience</h2>${experience.map((j) => `<a class="mini ${/freelance/i.test(j.role) ? 'z' : ''}" href="/experience/#${slug(j.company)}">${esc(j.company)}<span>${esc(j.role)}</span><span>${esc(j.dates)}</span></a>`).join('')}`,
  debug: () => `<h2>Run and debug</h2><p>Pick a journey and step through the real system, one hop at a time.</p>${journeys.map((j) => `<h3>${file(j.file)?.name}</h3>${j.routes.map((r, i) => `<button type="button" class="jr" data-journey="${j.key}:${i}" ${run?.route === r ? 'aria-current="true"' : ''}>${play}${esc(r.name)}</button>`).join('')}`).join('')}${run ? `<h3>Call stack</h3><ol class="stack">${run.route.steps.slice(0, run.i + 1).map((s, k) => `<li class="${k === run!.i ? 'now' : ''}">${esc(s.say)}</li>`).reverse().join('')}</ol>` : ''}`,
  demos: () => `<h2>Live demos</h2>${demos.map((d, i) => `<button type="button" class="ex" data-demo="${i}"><strong>${d.name}</strong><span>${d.text}</span></button>`).join('')}`,
};
const shown = () => (compact.matches ? root.classList.contains('drawer') : !root.classList.contains('no-side'));

export function draw() {
  explorer.hidden = view !== 'explorer';
  box.hidden = view === 'explorer';
  if (view !== 'explorer') box.innerHTML = views[view]();
  if (view === 'search') void results();
  mark();
}
function mark() {
  $$('.activity [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view && shown())));
  const drawer = compact.matches && shown();
  $('.editor').inert = drawer; // the page behind an open drawer is not reachable
  side.toggleAttribute('data-open', drawer);
}
async function results() {
  const out = $('.found', side), q = term.trim();
  if (q.length < 2) { out.innerHTML = ''; return; }
  if (!words) {
    out.innerHTML = '<p>Reading the pages…</p>';
    try { words = await everything(); } catch { out.innerHTML = '<p>The pages could not be loaded. Check your connection and type again.</p>'; return; }
    if (q !== term.trim() || !out.isConnected) return;
  }
  hits = matches(words, new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  const by = files.filter((f) => hits.some((h) => h.block.file === f));
  out.innerHTML = `<p>${hits.length ? `${hits.length} result${hits.length > 1 ? 's' : ''} in ${by.length} file${by.length > 1 ? 's' : ''}` : `Nothing found for “${esc(q)}”. Try a shorter word.`}</p>${by.map((f) => `<div class="row">${icon(f)}<span>${esc(f.name)}</span></div>${hits.map((h, i) => (h.block.file === f ? `<button type="button" class="hit" data-hit="${i}">${snippet(h, 12)}</button>` : '')).join('')}`).join('')}`;
}
side.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.id === 'find') { term = t.value; void results(); } });

export function closeDrawer() { root.classList.remove('drawer'); mark(); }
export function toggleSide() { root.classList.toggle(compact.matches ? 'drawer' : 'no-side'); mark(); }
export function openView(id: string) {
  const same = id === view && shown();
  view = id;
  if (compact.matches) root.classList.toggle('drawer', !same); else root.classList.toggle('no-side', same);
  draw();
  if (id === 'search' && !same) $('#find').focus();
}
export async function demo(i: number) {
  closeDrawer();
  await go(file(demos[i].file)!.href, (a) => $(demos[i].at, a));
}
side.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-hit], [data-journey], [data-demo]');
  if (!t) return;
  closeDrawer();
  if (t.dataset.hit) void reveal(hits[+t.dataset.hit].block);
  else if (t.dataset.demo) void demo(+t.dataset.demo);
  else { const [k, i] = t.dataset.journey!.split(':'); void debug(k as Key, +i); }
});
document.addEventListener('debug', () => {
  if (run && !compact.matches && view !== 'debug') { view = 'debug'; draw(); } else if (view === 'debug') draw();
});
document.addEventListener('side', mark);
document.addEventListener('page', () => {
  const heads = $$('h2[id]', article());
  $('.outline').hidden = !heads.length;
  $('.outline > div').innerHTML = heads.map((h) => `<a class="row" href="#${h.id}"><span>${esc(active === 'experience' ? h.textContent!.split(', ').pop()! : h.textContent!)}</span></a>`).join('');
});
compact.addEventListener('change', () => { root.classList.remove('drawer'); mark(); });
