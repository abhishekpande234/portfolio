// Where you are: the path above the page, the outline, the status bar, the minimap and the spider's thread.
import { $, $$, esc } from './util';
import { active, article, file, scroller } from './pages';

const map = $('.minimap');
const scale = () => Math.min(0.12, scroller.clientHeight / scroller.scrollHeight);
export function spy() {
  const top = scroller.getBoundingClientRect().top + 90, max = scroller.scrollHeight - scroller.clientHeight;
  const heads = $$('h2[id]', article());
  let now = heads.filter((h) => h.getBoundingClientRect().top <= top).pop();
  if (max > 0 && scroller.scrollTop > max - 4 && heads.length && heads.at(-1)!.getBoundingClientRect().top < scroller.getBoundingClientRect().bottom) now = heads.at(-1);
  $$<HTMLAnchorElement>('.outline a').forEach((a) => (now && a.hash === `#${now.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  const f = file(active);
  $('.crumbs').innerHTML = [f?.dir, f?.name ?? '404', now?.textContent].filter(Boolean).map((x) => esc(x!)).join('<i>&rsaquo;</i>');
  const p = max > 0 ? scroller.scrollTop / max : 0, shown = map.offsetWidth > 0, k = scale();
  $('.spider').style.setProperty('--thread', `${shown ? Math.round(40 + p * Math.max(0, scroller.clientHeight - 110)) : 8}px`);
  $('.editor').toggleAttribute('data-scrolled', scroller.scrollTop > 60);
  if (shown) $('i', map).style.cssText = `top:${scroller.scrollTop * k}px;height:${scroller.clientHeight * k}px`;
}
function draw() {
  if (!map.offsetWidth) return;
  const k = scale(), box = scroller.getBoundingClientRect(), base = box.top - scroller.scrollTop, w = scroller.clientWidth;
  const big = 'canvas:not(.heroweb), video, .same-phones, .sys-map, .say-body';
  const bars = $$(`h1, h2, h3, p, li, .l, tr, ${big}`, article()).flatMap((el) => {
    const solid = el.matches(big);
    if (el.closest('.demo') && !solid) return [];
    const r = el.getBoundingClientRect();
    if (!r.height) return [];
    const cls = solid ? 'd' : el.matches('h1, h2, h3') ? 'h' : '', rows = cls ? 1 : Math.max(1, Math.round(r.height / 24)), long = cls === 'd' ? 1e9 : el.textContent!.length * 7;
    return Array.from({ length: rows }, (_, i) => `<u class="${cls}" style="top:${((r.top - base + (i * r.height) / rows) * k).toFixed(1)}px;left:${(8 + ((r.left - box.left) / w) * 58).toFixed(1)}px;width:${Math.max(2, (Math.min(r.width, i === rows - 1 ? long - i * r.width : r.width) / w) * 58).toFixed(1)}px;height:${cls ? Math.max(2, r.height * k * 0.8).toFixed(1) : 1.5}px"></u>`);
  });
  $$('u', map).forEach((u) => u.remove());
  map.insertAdjacentHTML('afterbegin', bars.join(''));
}
let frame = 0, late = 0;
scroller.addEventListener('scroll', () => { frame ||= requestAnimationFrame(() => { frame = 0; spy(); }); }, { passive: true });
const sized = new ResizeObserver(() => { spy(); clearTimeout(late); late = window.setTimeout(draw, 120); });
sized.observe(scroller);
sized.observe(article());
document.addEventListener('page', () => { sized.observe(article()); $('.lang').textContent = file(active)?.lang ?? ''; spy(); });

const jump = (e: PointerEvent) => { scroller.scrollTop = (e.clientY - map.getBoundingClientRect().top) / scale() - scroller.clientHeight / 2; };
map.addEventListener('pointerdown', (e) => { map.setPointerCapture(e.pointerId); jump(e); });
map.addEventListener('pointermove', (e) => { if (e.buttons) jump(e); });

let cur: Element | null = null;
scroller.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target as Element, b = t.closest('.page > *'), l = t.closest('.l'), el = l ?? b;
  if (b !== cur) { cur?.classList.remove('cur'); b?.classList.add('cur'); cur = b; }
  if (el) $('.pos').textContent = `Ln ${[...el.parentElement!.children].filter((x) => !l || x.matches('.l')).indexOf(el) + 1}, Col ${Math.max(1, Math.round((e.clientX - el.getBoundingClientRect().left - 64) / 7.8) + 1)}`;
}, { passive: true });
