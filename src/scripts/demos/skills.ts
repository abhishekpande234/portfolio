// "Find references" for skills, using what the pages really say. On a narrow screen the results open
// under the line you pressed, the way an editor's peek view does.
import { $, $$, esc } from '../util';
import { everything, files, reveal, type Block } from '../pages';
import { matches, snippet, type Hit } from '../find';
import { skillWords } from '../../data/editor';

export default (page: HTMLElement) => {
  const split = $('.split', page), refs = $('.refs', page), skills = $$<HTMLButtonElement>('.skill', page);
  let hits: Hit[] = [], all: Block[] = [], shown = '';
  const wide = () => split.clientWidth > 640;

  function look(b: HTMLButtonElement) {
    const name = b.dataset.skill!;
    if (!wide()) { if (refs.previousElementSibling !== b.closest('.l')) b.closest('.l')!.after(refs); } else if (refs.parentElement !== split) split.append(refs);
    if (name === shown) return;
    shown = name;
    skills.forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
    hits = matches(all, new RegExp(skillWords[name] ?? name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')).slice(0, wide() ? 14 : 5);
    refs.innerHTML = `<p>${esc(name)}</p>${hits.length
      ? files.filter((f) => hits.some((h) => h.block.file === f)).map((f) => `<h2>${esc(f.name)}</h2>${hits.map((h, i) => (h.block.file === f ? `<button type="button" class="hit" data-ref="${i}">${snippet(h, 44)}</button>` : '')).join('')}`).join('')
      : '<p>Part of my daily work. No page here writes about it yet.</p>'}`;
  }
  skills.forEach((b) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && wide()) look(b); });
    b.addEventListener('focus', () => { if (wide()) look(b); });
    b.addEventListener('click', () => look(b));
  });
  refs.addEventListener('click', (e) => {
    const i = (e.target as Element).closest<HTMLElement>('[data-ref]')?.dataset.ref;
    if (i) void reveal(hits[+i].block);
  });
  everything().then((x) => { all = x; if (wide()) look(skills.find((s) => s.dataset.skill === 'BLoC/Cubit') ?? skills[0]); }, () => { refs.innerHTML = '<p>The other pages could not be loaded. Check your connection and reload.</p>'; });
};
