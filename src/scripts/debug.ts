// The system maps, and the debugger that steps through a journey one hop at a time.
import { $, $$, NS, calm, compact, esc, root, tell } from './util';
import { active, article, file, go, jump } from './pages';
import { print } from './terminal';
import * as architecture from '../data/architecture';
import type { Route } from '../data/architecture';

export type Key = 'snuggleSync' | 'stet';
export const journeys: { key: Key; file: string; routes: Route[] }[] = [
  { key: 'snuggleSync', file: 'snuggle-sync', routes: architecture.snuggleSync.routes },
  { key: 'stet', file: 'stet', routes: architecture.stet.routes },
];
type Map_ = { sys: HTMLElement; say: HTMLElement; light: (ids: string[], main: string | null, spokes?: boolean) => void; pulse: (ids: string[]) => void };
const maps = new Map<Key, Map_>();
export let run: { key: Key; route: Route; n: number; i: number; playing: boolean; timer: number } | null = null;
const HINT = '<p>Pick a box to see what it does, or run a journey to step through it.</p>';

export default (page: HTMLElement) => $$('[data-sys]', page).forEach((sys) => {
  const key = sys.dataset.sys as Key, A = architecture[key];
  const map = $('.sys-map', sys), wires = $<SVGSVGElement>('.sys-wires', sys), say = $('.sys-say', sys);
  const boxes = $$<HTMLButtonElement>('[data-box]', sys), byId = new Map(boxes.map((b) => [b.dataset.box!, b]));
  let paths: SVGPathElement[] = [];
  const rect = (id: string) => {
    const m = map.getBoundingClientRect(), r = byId.get(id)!.getBoundingClientRect();
    return { l: r.left - m.left, r: r.right - m.left, t: r.top - m.top, b: r.bottom - m.top, x: (r.left + r.right) / 2 - m.left, y: (r.top + r.bottom) / 2 - m.top };
  };
  const wire = () => {
    const lit = paths.map((p) => p.classList.contains('on'));
    paths = A.links.map(([from, to], i) => {
      const a = rect(from), b = rect(to), p = document.createElementNS(NS, 'path') as SVGPathElement;
      let d: string;
      if (Math.abs(a.x - b.x) < 8) {
        // Same column: straight down to a neighbour, or round the outside past the boxes between them.
        const [up, low] = a.y < b.y ? [a, b] : [b, a];
        const between = A.boxes.some((k) => { const r = rect(k.id); return Math.abs(r.x - a.x) < 8 && r.y > up.y + 1 && r.y < low.y - 1; });
        d = between ? `M${up.r} ${up.y}C${up.r + 24} ${up.y} ${low.r + 24} ${low.y} ${low.r} ${low.y}` : `M${up.x} ${up.b}L${low.x} ${low.t}`;
      } else {
        const right = b.x > a.x, [x1, x2] = right ? [a.r, b.l] : [a.l, b.r], o = right ? -5 : 5, mid = (x1 + x2) / 2;
        d = `M${x1} ${a.y + o}C${mid} ${a.y + o} ${mid} ${b.y + o} ${x2} ${b.y + o}`;
      }
      p.setAttribute('d', d);
      if (lit[i]) p.classList.add('on');
      return p;
    });
    wires.replaceChildren(...paths);
  };
  const light: Map_['light'] = (ids, main, spokes) => {
    sys.toggleAttribute('data-focus', ids.length > 0);
    boxes.forEach((b) => { b.classList.toggle('on', ids.includes(b.dataset.box!)); b.classList.toggle('main', b.dataset.box === main); });
    A.links.forEach(([a, b], i) => paths[i]?.classList.toggle('on', spokes ? a === main || b === main : ids.includes(a) && ids.includes(b)));
  };
  // A dot travels each wire of the current step, in the direction of the journey.
  const pulse = (ids: string[]) => {
    if (calm || !wires.getClientRects().length) return;
    ids.slice(1).forEach((id, k) => {
      const i = A.links.findIndex(([a, b]) => (a === ids[k] && b === id) || (b === ids[k] && a === id));
      if (i < 0) return;
      const path = paths[i], len = path.getTotalLength(), r = rect(ids[k]);
      const gap = (p: DOMPoint) => Math.hypot(Math.max(r.l - p.x, 0, p.x - r.r), Math.max(r.t - p.y, 0, p.y - r.b));
      const forward = gap(path.getPointAtLength(0)) <= gap(path.getPointAtLength(len));
      const dot = document.createElementNS(NS, 'circle') as SVGCircleElement, t0 = performance.now() + k * 550;
      dot.setAttribute('r', '4');
      wires.append(dot);
      const move = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - t0) / 550)), p = path.getPointAtLength(len * (forward ? t : 1 - t));
        dot.setAttribute('cx', String(p.x)); dot.setAttribute('cy', String(p.y));
        dot.style.opacity = now < t0 ? '0' : '1';
        if (t < 1 && dot.isConnected) requestAnimationFrame(move); else dot.remove();
      };
      requestAnimationFrame(move);
    });
  };
  const inspect = (id: string) => {
    if (run?.key === key) stop();
    const box = A.boxes.find((b) => b.id === id)!, near = A.links.filter((l) => l.includes(id)).map(([a, b]) => (a === id ? b : a));
    light([id, ...near], id, true);
    say.innerHTML = `<p><strong>${esc(box.name)}</strong></p><p>${esc(box.what)}</p>`;
    // On a phone the explanation opens right under the group you pressed, not below the whole map.
    if (compact.matches || getComputedStyle(wires).display === 'none') byId.get(id)!.after(say); else map.after(say);
  };
  boxes.forEach((b) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && run?.key !== key) inspect(b.dataset.box!); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) inspect(b.dataset.box!); });
    b.addEventListener('click', () => inspect(b.dataset.box!));
  });
  $$('[data-route]', sys).forEach((b, i) => b.addEventListener('click', () => void debug(key, i)));
  new ResizeObserver(() => { if (map.offsetWidth) wire(); }).observe(map);
  void document.fonts?.ready.then(wire);
  maps.set(key, { sys, say, light, pulse });
  ready.get(key)?.();
});
const ready = new Map<Key, () => void>();

/* ---------- The debugger ---------- */
const bar = $('.debugbar');
export async function debug(key: Key, n: number) {
  stop();
  const j = journeys.find((x) => x.key === key)!;
  if (active !== j.file && !(await go(file(j.file)!.href))) return;
  if (!maps.has(key)) await new Promise<void>((done) => ready.set(key, done)); // the page has just opened
  const m = maps.get(key)!;
  run = { key, route: j.routes[n], n, i: 0, playing: !calm, timer: 0 };
  $('.sys-map', m.sys).after(m.say);
  m.sys.dataset.debug = '';
  root.classList.add('debugging');
  $('.dbg').hidden = bar.hidden = false;
  $$('[data-route]', m.sys).forEach((b, k) => b.setAttribute('aria-pressed', String(k === n)));
  print(`debug "${esc(run.route.name)}"`);
  step(0);
  clock();
  jump(compact.matches ? $('.sys-map', m.sys) : m.sys, true, compact.matches ? 12 : 48);
}
function clock() {
  if (!run) return;
  clearInterval(run.timer);
  if (run.playing) run.timer = window.setInterval(() => {
    if (!run) return;
    if (run.i < run.route.steps.length - 1) step(run.i + 1);
    else { run.playing = false; clock(); tools(); }
  }, 2800);
}
const tool = (k: string, label: string, d: string) => `<button type="button" data-dbg="${k}" class="${k}" aria-label="${label}" title="${label}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
function tools() {
  if (!run) return;
  bar.innerHTML = `<p class="dbg-say">${esc(run.route.steps[run.i].say)}</p>`
    + (run.playing ? tool('pause', 'Pause', 'M5 3v10M11 3v10') : tool('play', 'Continue', 'M4 2.500v11l9-5.500z'))
    + tool('back', 'Step back', 'M3 5.500C6 1.500 11 2.500 13 7M3 2v3.500h3.500M9.500 12a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0z')
    + tool('next', 'Step over', 'M13 5.500C10 1.500 5 2.500 3 7M13 2v3.500H9.500M9.500 12a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0z')
    + tool('again', 'Restart', 'M13 8a5 5 0 1 1-1.500-3.500M12.500 1.500v3.200H9.300') + tool('stop', 'Stop', 'M3.500 3.500h9v9h-9z')
    + `<span>Step ${run.i + 1} of ${run.route.steps.length}</span>`;
}
export function step(i: number) {
  if (!run) return;
  const { steps } = run.route, m = maps.get(run.key)!;
  run.i = Math.max(0, Math.min(steps.length - 1, i));
  const at = steps[run.i].at;
  m.say.innerHTML = `<ol>${steps.map((s, k) => `<li class="${k === run!.i ? 'now' : ''}"><button type="button" data-step="${k}" ${k === run!.i ? 'aria-current="step"' : ''}>${esc(s.say)}</button></li>`).join('')}</ol>`;
  m.light(at, at.at(-1)!);
  m.pulse(at);
  tools();
  // On a phone only part of the map fits. Keep the box that is working in sight.
  const box = $(`[data-box="${at.at(-1)}"]`, m.sys);
  if (compact.matches && run.i) { const b = box.getBoundingClientRect(); if (b.bottom > bar.getBoundingClientRect().top - 8 || b.top < $('.top').getBoundingClientRect().bottom + 8) jump(box, true, 120); }
  tell('debug');
}
export function stop() {
  if (!run) return;
  clearInterval(run.timer);
  const m = maps.get(run.key)!;
  run = null;
  delete m.sys.dataset.debug;
  $$('[data-route]', m.sys).forEach((b) => b.setAttribute('aria-pressed', 'false'));
  root.classList.remove('debugging');
  $('.dbg').hidden = bar.hidden = true;
  m.light([], null);
  m.say.innerHTML = HINT;
  tell('debug');
}
bar.addEventListener('click', (e) => {
  const k = (e.target as Element).closest<HTMLElement>('[data-dbg]')?.dataset.dbg;
  if (!k || !run) return;
  if (k === 'stop') return stop();
  if (k === 'pause') run.playing = false;
  if (k === 'play') { run.playing = true; if (run.i === run.route.steps.length - 1) step(0); }
  if (k === 'next' || k === 'back') { run.playing = false; step(run.i + (k === 'next' ? 1 : -1)); }
  if (k === 'again') { run.playing = !calm; step(0); }
  clock();
  tools();
  $(`[data-dbg="${k === 'pause' ? 'play' : k === 'play' ? 'pause' : k}"]`, bar)?.focus({ preventScroll: true });
});
document.addEventListener('click', (e) => {
  const k = (e.target as Element).closest<HTMLElement>('[data-step]')?.dataset.step;
  if (!k || !run) return;
  run.playing = false;
  clock();
  step(+k);
  $(`[data-step="${k}"]`, article())?.focus({ preventScroll: true });
});
document.addEventListener('page', () => { if (run && journeys.find((j) => j.key === run!.key)!.file !== active) stop(); });
