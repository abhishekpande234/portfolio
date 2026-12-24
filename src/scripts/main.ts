import { $, calm, compact, isMac, root, toast } from './util';
import { article, begin, close, go } from './pages';
import { spy } from './here';
import { closeDrawer, draw, openView, toggleSide } from './side';
import { button, commands, panel, print, togglePanel, type } from './terminal';
import { ask, nextTheme, setTheme } from './palette';
import { arm, shoot } from './spider';
import { debug } from './debug';

// Commands that need other parts of the editor.
Object.assign(commands, {
  theme: () => `Theme: ${nextTheme()}`,
  web: () => arm(true),
  debug: () => debug('snuggleSync', 0),
  run: async () => { await go('/'); $('[data-run]', article())?.click(); },
});

const act: Record<string, () => void> = {
  palette: () => ask(), theme: () => ask('theme'), side: toggleSide, panel: togglePanel, problems: () => panel('problems'), 'drawer-close': closeDrawer,
};
document.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-cmd], [data-view], [data-close], [data-panel], [data-type], [data-copy]');
  if (!t) return;
  const d = t.dataset;
  if (d.cmd) act[d.cmd]?.();
  else if (d.view) openView(d.view);
  else if (d.close) close(d.close);
  else if (d.panel) panel(d.panel as 'terminal' | 'problems');
  else if (d.type) void type(d.type);
  else if (d.copy) navigator.clipboard.writeText(d.copy).then(() => toast('Address copied.'), () => toast(`Copying is blocked here. The address is ${d.copy}`));
});

const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pos = 0;
document.addEventListener('keydown', (e) => {
  const mod = isMac ? e.metaKey : e.ctrlKey, k = e.key.toLowerCase();
  if (mod && k === 'k') { e.preventDefault(); ask(); }
  else if (mod && k === 'b') { e.preventDefault(); toggleSide(); }
  else if (e.ctrlKey && e.key === '`') { e.preventDefault(); togglePanel(); }
  else if (e.key === 'Escape') { if (root.classList.contains('drawer')) closeDrawer(); else if (root.classList.contains('armed')) arm(false); }
  if ((e.target as Element).closest?.('input')) return;
  pos = e.key === code[pos] ? pos + 1 : e.key === code[0] ? 1 : 0;
  if (pos === code.length) {
    pos = 0;
    setTheme('neighbour');
    if (!calm) for (let i = 0; i < 9; i++) setTimeout(() => shoot(Math.random() * innerWidth, Math.random() * innerHeight), i * 90);
    toast('With great power comes great state management.');
  }
});

// Keep the editor above an on-screen keyboard. Pinch zoom also shrinks the viewport, and must not count.
const vv = window.visualViewport;
const fit = () => { if (vv && vv.scale < 1.05) root.style.setProperty('--h', compact.matches && innerHeight - vv.height > 90 ? `${vv.height}px` : ''); };
vv?.addEventListener('resize', fit);

setTheme(root.dataset.theme ?? 'dark', false);
print(`Welcome. This is a working terminal. Type a command or press one: ${['help', 'open stet', 'debug', 'theme'].map((c) => button(c)).join('  ')}`);
begin();
draw();
spy();
