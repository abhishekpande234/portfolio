// The web behind the hero. Threads near the cursor light up and bend away.
type Node = { x: number; y: number; hx: number; hy: number; vx: number; vy: number; pin: boolean };
const SPOKES = 13;
const RINGS = 9;

function start(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  if (!ctx || !host) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let nodes: Node[][] = [];
  let w = 0;
  let h = 0;
  let frame = 0;
  const cursor = { x: -999, y: -999, on: false };

  const build = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Hung from the top right, where the spider's thread is.
    const cx = w - 28;
    const cy = -20;
    const reach = Math.min(Math.max(w * 0.72, 420), 980);
    nodes = Array.from({ length: SPOKES }, (_, s) => {
      const a = Math.PI * (0.5 + (s / (SPOKES - 1)) * 0.5);
      return Array.from({ length: RINGS + 1 }, (_, r) => {
        const sag = r && s % 2 ? 0.965 : 1; // rings dip between the spokes
        const d = Math.pow(r / RINGS, 1.25) * reach * sag;
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        return { x, y, hx: x, hy: y, vx: 0, vy: 0, pin: r === 0 || r === RINGS };
      });
    });
    draw();
  };

  const line = (a: Node, b: Node, accent: string, ink: string) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const near = cursor.on ? Math.max(0, 1 - Math.hypot(mx - cursor.x, my - cursor.y) / 170) : 0;
    const fade = Math.min(1, Math.max(0, (mx / w - 0.28) / 0.4)); // keep threads off the text
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = near > 0.05 ? accent : ink;
    ctx.globalAlpha = fade * ((w < 640 ? 0.09 : 0.17) + near * 0.6);
    ctx.lineWidth = 1 + near * 0.8;
    ctx.stroke();
  };
  const draw = () => {
    const css = getComputedStyle(canvas);
    const ink = css.color;
    const accent = css.getPropertyValue('--accent');
    ctx.clearRect(0, 0, w, h);
    for (let s = 0; s < SPOKES; s++) {
      for (let r = 0; r <= RINGS; r++) {
        if (r < RINGS) line(nodes[s][r], nodes[s][r + 1], accent, ink);
        if (r && s < SPOKES - 1) line(nodes[s][r], nodes[s + 1][r], accent, ink);
      }
    }
    ctx.globalAlpha = 1;
  };
  const tick = () => {
    let energy = 0;
    for (const spoke of nodes) {
      for (const n of spoke) {
        if (n.pin) continue;
        const dx = n.x - cursor.x;
        const dy = n.y - cursor.y;
        const d = Math.hypot(dx, dy) || 1;
        if (cursor.on && d < 120) {
          const push = (1 - d / 120) * 1.9;
          n.vx += (dx / d) * push;
          n.vy += (dy / d) * push;
        }
        n.vx = (n.vx + (n.hx - n.x) * 0.045) * 0.88;
        n.vy = (n.vy + (n.hy - n.y) * 0.045) * 0.88;
        n.x += n.vx;
        n.y += n.vy;
        energy += Math.abs(n.vx) + Math.abs(n.vy);
      }
    }
    draw();
    frame = energy > 0.4 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  build();
  new ResizeObserver(build).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (still) return;
  host.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    cursor.x = e.clientX - r.left;
    cursor.y = e.clientY - r.top;
    cursor.on = true;
    wake();
  }, { passive: true });
  host.addEventListener('pointerleave', () => { cursor.on = false; wake(); });
  host.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    for (const n of nodes.flat()) {
      const d = Math.hypot(n.x - x, n.y - y) || 1;
      if (n.pin || d > 260) continue;
      const kick = (1 - d / 260) * 15;
      n.vx += ((n.x - x) / d) * kick;
      n.vy += ((n.y - y) / d) * kick;
    }
    wake();
  }, { passive: true });
}
export default (page: ParentNode) => page.querySelectorAll<HTMLCanvasElement>('[data-hero-web]').forEach(start);
