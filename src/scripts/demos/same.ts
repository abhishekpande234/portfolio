import { resolveVisibleStrokes, type CanvasEvent, type Stroke } from '../../lib/canvas-order';
type Drawn = Stroke & { color: string; name: string; d: string };
const make = (n: number, name: string, color: string, d: string): Drawn => ({ strokeId: `s${n}`, canvasEpoch: 1, clientSequence: n, startedAtServer: n * 100, startedAtClient: n * 100, name, color, d });
// Every stroke crosses the others, so the paint order always shows.
const strokes = [
  make(1, 'yellow', '#f4b740', 'M25 60C70 40 120 150 178 128'),
  make(2, 'blue', '#4f74d9', 'M30 150C80 140 110 60 172 48'),
  make(3, 'ink', '#14110f', 'M100 22C80 70 128 120 98 178'),
  make(4, 'orange', '#ff5a36', 'M22 104C70 84 120 122 180 88'),
  make(5, 'green', '#3f9d7c', 'M52 28C60 90 130 100 150 172'),
];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = (xs: Drawn[]) => xs.map((s) => s.strokeId).join();

export default (page: ParentNode) => page.querySelectorAll<HTMLElement>('[data-same]').forEach((root) => {
  const area = root.querySelector<HTMLElement>('.same-phones')!;
  const screens = Array.from(root.querySelectorAll<SVGSVGElement>('[data-screen]'));
  const orders = Array.from(root.querySelectorAll<HTMLElement>('[data-order]'));
  const verdict = root.querySelector<HTMLElement>('[data-verdict]')!;
  const modes = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-mode]'));
  const undo = root.querySelector<HTMLButtonElement>('[data-undo]')!;
  let mode = 'arrival';
  let events: CanvasEvent[] = [];
  let queue: Drawn[][] = [[], []];
  let got: Drawn[][] = [[], []];
  let timer = 0;

  const picture = (i: number) => (mode === 'rule'
    ? resolveVisibleStrokes({ strokes: got[i], events, currentEpoch: 1 })
    : got[i].filter((s) => !events.some((e) => e.targetStrokeId === s.strokeId)));

  const paint = (fresh: (Drawn | undefined)[] = []) => {
    screens.forEach((svg, i) => {
      svg.replaceChildren(...picture(i).map((s) => {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', s.d);
        p.setAttribute('stroke', s.color);
        p.setAttribute('pathLength', '1');
        p.dataset.id = s.strokeId;
        if (fresh[i] === s) p.classList.add('new');
        return p;
      }));
      orders[i].replaceChildren(...got[i].map((s) => { const dot = document.createElement('i'); dot.style.background = s.color; dot.title = s.name; return dot; }));
    });
    const done = got[0].length === strokes.length && got[1].length === strokes.length;
    const same = ids(picture(0)) === ids(picture(1));
    const [head, why] = !done
      ? ['Strokes are arriving…', 'Each phone hears about them in its own order.']
      : same
        ? ['Same picture.', 'They arrived in a different order, but both phones sorted them by server time before painting.']
        : ['Two different pictures.', 'Look at the middle, where the strokes cross. Now switch on the Snuggle Sync rule.'];
    const small = document.createElement('small');
    small.textContent = why;
    verdict.replaceChildren(head, small);
  };
  const send = () => {
    window.clearInterval(timer);
    const a = shuffle(strokes);
    let b = shuffle(strokes);
    const seen = (xs: Drawn[]) => ids(xs.filter((s) => !events.some((e) => e.targetStrokeId === s.strokeId)));
    while (seen(b) === seen(a)) b = shuffle(strokes);
    queue = [a, b];
    got = calm ? [a, b] : [[], []];
    paint();
    if (calm) return;
    timer = window.setInterval(() => {
      const next = queue.map((q, i) => q[got[i].length]);
      next.forEach((s, i) => { if (s) got[i].push(s); });
      paint(next);
      if (got[0].length === strokes.length) window.clearInterval(timer);
    }, 480);
  };
  modes.forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode!;
    modes.forEach((m) => m.setAttribute('aria-pressed', String(m === b)));
    paint();
  }));
  undo.addEventListener('click', () => {
    const on = events.length === 0;
    events = on ? [{ type: 'undo', canvasEpoch: 1, clientSequence: 9, targetStrokeId: 's2' }] : [];
    undo.setAttribute('aria-pressed', String(on));
    undo.textContent = on ? 'Redo the blue stroke' : 'Undo the blue stroke';
    paint();
  });
  root.querySelector('[data-send]')!.addEventListener('click', send);
  // Point at a stroke on one phone to find it on both.
  area.addEventListener('pointerover', (e) => {
    const id = (e.target as Element).closest<SVGPathElement>('path[data-id]')?.dataset.id;
    area.toggleAttribute('data-hover', !!id);
    area.querySelectorAll<SVGPathElement>('path').forEach((p) => p.classList.toggle('hot', p.dataset.id === id));
  });
  area.addEventListener('pointerleave', () => area.removeAttribute('data-hover'));

  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); send(); } }, { threshold: 0.4 });
  io.observe(root);
});
