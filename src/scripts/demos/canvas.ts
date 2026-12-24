// The two phones: strokes drawn on one appear on the other. Plain <canvas> and pointer events, no backend.
type Pt = [number, number];
type Stroke = { color: string; pts: Pt[] };
const ACCENT = '#ff5a36';
const INK = '#14110f';

function doodle(): Stroke[] {
  const heart: Pt[] = [];
  const smile: Pt[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    heart.push([0.5 + (x / 16) * 0.27, 0.36 - (y / 17) * 0.17]);
  }
  for (let i = 0; i <= 24; i++) {
    const a = ((25 + (i / 24) * 130) * Math.PI) / 180;
    smile.push([0.5 + 0.2 * Math.cos(a), 0.64 + 0.1 * Math.sin(a)]);
  }
  return [
    { color: ACCENT, pts: heart },
    { color: INK, pts: [[0.4, 0.62], [0.402, 0.622]] },
    { color: INK, pts: [[0.6, 0.62], [0.602, 0.622]] },
    { color: INK, pts: smile },
  ];
}

function setup(root: HTMLElement) {
  const pads = Array.from(root.querySelectorAll<HTMLCanvasElement>('canvas[data-pad]'));
  const strokes: Stroke[] = [];
  let current: Stroke | null = null;
  let owner: HTMLCanvasElement | null = null;
  let timer: number | undefined;
  let delay: number | undefined;
  let dpr = 1;

  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of pads) {
      const r = c.getBoundingClientRect();
      c.width = Math.max(1, Math.round(r.width * dpr));
      c.height = Math.max(1, Math.round(r.height * dpr));
    }
  };
  const redraw = () => {
    for (const c of pads) {
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      const { width: W, height: H } = c;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2.5 * dpr, W * 0.022);
      for (const s of strokes) {
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        s.pts.forEach((p, i) => (i ? ctx.lineTo(p[0] * W, p[1] * H) : ctx.moveTo(p[0] * W, p[1] * H)));
        ctx.stroke();
      }
    }
  };
  const stopAnimation = () => {
    if (timer) window.clearInterval(timer);
    if (delay) window.clearTimeout(delay);
    timer = delay = undefined;
  };
  const play = () => {
    const list = doodle();
    let si = 0;
    let pi = 0;
    timer = window.setInterval(() => {
      if (si >= list.length) return stopAnimation();
      const src = list[si];
      if (pi === 0) strokes.push({ color: src.color, pts: [] });
      const cur = strokes[strokes.length - 1];
      for (let k = 0; k < 2 && pi < src.pts.length; k++) cur.pts.push(src.pts[pi++]);
      redraw();
      if (pi >= src.pts.length) { si++; pi = 0; }
    }, 16);
  };
  const point = (c: HTMLCanvasElement, e: PointerEvent): Pt => {
    const r = c.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };

  for (const c of pads) {
    c.addEventListener('pointerdown', (e) => {
      stopAnimation();
      c.setPointerCapture(e.pointerId);
      const p = point(c, e);
      owner = c;
      root.dataset.drawing = 'true';
      current = { color: c.dataset.pad === 'a' ? ACCENT : INK, pts: [p, [p[0] + 0.001, p[1]]] };
      strokes.push(current);
      redraw();
    });
    c.addEventListener('pointermove', (e) => {
      if (!current || owner !== c) return;
      current.pts.push(point(c, e));
      redraw();
    });
    const end = () => { current = null; owner = null; delete root.dataset.drawing; };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }
  root.querySelector('[data-clear]')?.addEventListener('click', () => {
    stopAnimation();
    strokes.length = 0;
    current = null;
    redraw();
  });

  size();
  new ResizeObserver(() => { size(); redraw(); }).observe(pads[0]);

  // Reduced motion: show the finished drawing and never animate.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) {
    strokes.push(...doodle());
    redraw();
  } else {
    // Play the doodle once, when the demo scrolls into view.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        io.disconnect();
        delay = window.setTimeout(play, 400);
      }
    }, { threshold: 0.5 });
    io.observe(root);
  }
}

export default (page: ParentNode) => page.querySelectorAll<HTMLElement>('[data-canvas-demo]').forEach(setup);
