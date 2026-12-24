// Starts what is on a page, once. Each demo is only downloaded when a page that has it opens.
import { $$, calm } from '../util';

const demos: [string, () => Promise<{ default: (page: HTMLElement) => void }>][] = [
  ['[data-hero-web]', () => import('./web')],
  ['[data-dart]', () => import('./dart')],
  ['[data-canvas-demo]', () => import('./canvas')],
  ['[data-same]', () => import('./same')],
  ['[data-say]', () => import('./say')],
  ['[data-film]', () => import('./film')],
  ['[data-skill]', () => import('./skills')],
  ['[data-sys]', () => import('../debug')],
];
const done = new WeakSet<Element>();

export function start(page: HTMLElement) {
  if (done.has(page)) return;
  done.add(page);
  for (const [at, load] of demos) if (page.querySelector(at)) void load().then((m) => m.default(page));
  $$('.flow', page).forEach(flow);
}

/** The steps of a flow light up one after another, or up to the one you point at. */
function flow(f: HTMLElement) {
  const steps = $$('li', f);
  const lit = (n: number) => steps.forEach((s, i) => s.classList.toggle('lit', i <= n));
  let timer = 0;
  steps.forEach((s, i) => s.addEventListener('pointerenter', () => { clearInterval(timer); lit(i); }));
  if (calm) return lit(steps.length);
  const seen = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    let i = 0;
    timer = window.setInterval(() => { lit(i++); if (i >= steps.length) clearInterval(timer); }, 650);
  }, { threshold: 0.4 });
  seen.observe(f);
}
