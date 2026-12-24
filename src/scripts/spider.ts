// Spider-Man nods. All original shapes, no logo and no character art.
import { $, NS, root, toast } from './util';
import { scroller } from './pages';

const spider = $('.spider button'), webs = $<SVGSVGElement>('.webs');
export function arm(on: boolean) {
  root.classList.toggle('armed', on);
  spider.setAttribute('aria-pressed', String(on));
  const touch = matchMedia('(pointer: coarse)').matches;
  toast(on ? `Web-shooter armed. ${touch ? 'Tap' : 'Click'} anywhere on the page. ${touch ? 'Tap the spider' : 'Esc'} to stop.` : 'Thwip. Back to Flutter.');
}
export function shoot(x: number, y: number) {
  const r = spider.getBoundingClientRect(), g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path');
  const at = (i: number, d: number) => { const a = (i / 8) * Math.PI * 2; return `${x + Math.cos(a) * d} ${y + Math.sin(a) * d}`; };
  let d = `M${r.left + r.width / 2} ${r.top + r.height / 2}L${x} ${y}`;
  for (let i = 0; i < 8; i++) d += `M${x} ${y}L${at(i, 30)}`;
  for (const k of [12, 23]) for (let i = 0; i <= 8; i++) d += `${i ? 'L' : 'M'}${at(i, k * (i % 2 ? 0.86 : 1))}`;
  p.setAttribute('d', d);
  g.append(p);
  webs.append(g);
  setTimeout(() => g.remove(), 5000);
}
spider.addEventListener('click', () => arm(!root.classList.contains('armed')));
scroller.addEventListener('click', (e) => {
  if (root.classList.contains('armed') && !(e.target as Element).closest('a, button, input, canvas[data-pad], video')) shoot(e.clientX, e.clientY);
});

let title = '';
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { title = document.title; document.title = 'Spidey-sense tingling. Come back!'; } else if (title) document.title = title;
});
console.log('%cSpidey-sense tingling.', 'font:700 16px system-ui;color:#f14c4c');
console.log('Poking around? Try the spider on the right, or the Konami code.');
