// The panel under the editor: a small terminal that really works, and the list of known issues.
import { $, $$, compact, esc, root } from './util';
import { everything, file, files, go, reveal } from './pages';
import { problems } from '../data/editor';

const out = $('.out'), term = $('.term'), input = $<HTMLInputElement>('#cmd');
export function print(html: string) {
  out.insertAdjacentHTML('beforeend', `<div>${html}</div>`);
  while (out.children.length > 80) out.firstElementChild!.remove();
  term.scrollTop = term.scrollHeight;
}
export function panel(name: 'terminal' | 'problems') {
  root.classList.add('panel-open');
  term.hidden = name !== 'terminal';
  $('.probs').hidden = name !== 'problems';
  $$('[data-panel]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.panel === name)));
}
export function togglePanel() {
  if (root.classList.contains('panel-open')) return root.classList.remove('panel-open');
  panel('terminal');
  term.scrollTop = term.scrollHeight;
  if (!matchMedia('(pointer: coarse)').matches) input.focus(); // no surprise keyboard on a phone
}

export const button = (c: string, label = c) => `<button type="button" data-type="${esc(c)}">${esc(label)}</button>`;
type Command = (rest: string) => string | void | Promise<string | void>;
export const commands: Record<string, Command> = {
  help: () => `Try ${['ls', 'open stet', 'whoami', 'run', 'debug', 'theme', 'web', 'contact', 'clear'].map((c) => button(c)).join('  ')}`,
  ls: () => files.map((f) => button(`open ${f.name}`, f.dir ? `${f.dir}/${f.name}` : f.name)).join('  '),
  whoami: () => 'You are a visitor. I am Abhishek, a Flutter developer in Bengaluru. 4+ years, Android and iOS.',
  clear: () => { out.textContent = ''; },
  contact: async () => { await go('/contact/'); return 'Opened contact.json'; },
  open: async (name) => {
    const n = name.replace(/^projects\//, ''), f = n && files.find((x) => x.name === n || x.id === n || x.name.startsWith(n));
    if (!f) return `${n ? `No file called “${esc(n)}”.` : 'Open what?'} ${button('ls')} shows them all.`;
    await go(f.href);
    return `Opened ${esc(f.name)}`;
  },
};
const past: string[] = [];
let at = 0;
export async function type(text: string) {
  const [name, ...rest] = text.trim().split(/\s+/);
  if (!name) return;
  past.push(text);
  at = past.length;
  print(`<span class="me">visitor@bengaluru %</span> ${esc(text)}`);
  const key = name.toLowerCase();
  const said = Object.hasOwn(commands, key) ? await commands[key](rest.join(' ')) : `Command not found: ${esc(name)}. ${button('help')} lists what works.`;
  if (said) print(said);
  if (compact.matches && ['open', 'contact', 'run', 'debug', 'web'].includes(key)) root.classList.remove('panel-open'); // show what it opened
}
$('form', term).addEventListener('submit', (e) => { e.preventDefault(); void type(input.value); input.value = ''; });
input.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
  input.value = past[at] ?? '';
});
term.addEventListener('click', (e) => { if (!(e.target as Element).closest('button') && !String(getSelection())) input.focus(); });
$('.probs').addEventListener('click', async (e) => {
  const i = (e.target as Element).closest<HTMLElement>('[data-prob]')?.dataset.prob;
  if (!i) return;
  const p = problems[+i], all = await everything().catch(() => []);
  const b = all.find((x) => x.file.id === p.file && x.text.includes(p.find));
  if (compact.matches) root.classList.remove('panel-open');
  if (b) await reveal(b); else await go(file(p.file)!.href);
});
