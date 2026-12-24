import { split, suggest, lifetime, lifetimeNote, defaultRoutine, type Busy, type Item, type Slot } from '../../lib/stet-rules';
const FIRST = 6; // the day drawn runs from 6 am to midnight
const LAST = 24;
const now = { minute: 8 * 60, weekday: 2 }; // Wednesday, 8 am
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const clock = (m: number) => { const t = ((m % 1440) + 1440) % 1440; const h = Math.floor(t / 60); return `${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const names = { REMEMBER: 'Memory', REMINDER: 'Reminder', EVENT: 'Calendar event', QUESTION: 'Question', COMMAND: 'Command' };

export default (page: ParentNode) => page.querySelectorAll<HTMLElement>('[data-say]').forEach((root) => {
  const input = root.querySelector<HTMLInputElement>('input')!;
  const list = root.querySelector<HTMLElement>('[data-items]')!;
  const day = root.querySelector<HTMLElement>('[data-day]')!;
  const samples = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sample]'));
  const busyHours = new Map<number, string>([[11, 'Stand-up'], [15, 'Review'], [19, 'Dinner']]);
  let routine = { ...defaultRoutine };
  let items: Item[] = [];
  let pins: HTMLElement[] = [];

  const hours = Array.from({ length: LAST - FIRST }, (_, i) => {
    const h = FIRST + i;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'say-hour';
    const time = document.createElement('span');
    time.textContent = clock(h * 60).replace(':00', '');
    b.append(time, document.createElement('span'));
    b.addEventListener('click', () => {
      if (busyHours.has(h)) busyHours.delete(h);
      else busyHours.set(h, 'Busy');
      render(false);
    });
    day.append(b);
    return { h, b };
  });

  const el = (tag: string, cls: string, text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
  const hot = (i: number | null) => {
    root.toggleAttribute('data-hot', i !== null && !!pins[i]);
    pins.forEach((p, k) => p?.classList.toggle('hot', k === i));
  };

  function render(fresh: boolean) {
    const asleepAt = (m: number) => (routine.sleep <= routine.wake ? m >= routine.sleep && m < routine.wake : m >= routine.sleep || m < routine.wake);
    hours.forEach(({ h, b }) => {
      const sleeping = asleepAt(h * 60);
      const label = sleeping ? 'Asleep' : (busyHours.get(h) ?? '');
      b.disabled = sleeping;
      b.setAttribute('aria-pressed', String(!sleeping && busyHours.has(h)));
      b.setAttribute('aria-label', `${b.firstElementChild!.textContent} ${label || 'free'}`);
      b.lastElementChild!.textContent = label;
    });
    const busy: Busy[] = [...busyHours].map(([h, title]) => ({ start: h * 60, end: h * 60 + 60, title }));
    const slots: (Slot | null)[] = items.map((it) => {
      if (it.kind !== 'REMINDER' && it.kind !== 'EVENT') return null;
      const s = suggest(it, routine, busy, now);
      if (it.kind === 'EVENT') busy.push({ start: s.at, end: s.at + it.minutes, title: it.title }); // later parts plan around it
      return s;
    });

    list.replaceChildren(...items.map((it, i) => {
      const li = el('li', fresh ? 'say-item new' : 'say-item');
      li.style.setProperty('--late', `${i * 0.12}s`);
      const s = slots[i];
      const p = el('p', '');
      let title = it.title;
      if (s) {
        const d = Math.floor(s.at / 1440);
        p.append(el('b', '', `${d ? `${d === 1 ? 'Tomorrow' : days[(now.weekday + d) % 7]}, ` : ''}${clock(s.at)}`), s.moved ? `, moved, because ${s.reason}` : `, ${s.reason}`);
        if (s.clash) p.append(`. Heads up: it overlaps with “${s.clash}”`);
      } else if (it.kind === 'REMEMBER') {
        const life = lifetime(it.text);
        title = title.charAt(0).toUpperCase() + title.slice(1);
        p.textContent = `${lifetimeNote[life]}.`;
      } else if (it.kind === 'QUESTION') p.textContent = 'Looks through your memories and answers with your own words.';
      else if (it.command?.type === 'SetRoutine') { title = 'Changes your routine'; p.textContent = 'Your sleep hours just moved. Everything is planned around them.'; }
      else p.textContent = 'Changes what Stet just did.';
      li.append(el('span', 'say-kind', names[it.kind]), el('strong', '', title), p);
      li.addEventListener('pointerenter', () => hot(i));
      li.addEventListener('pointerleave', () => hot(null));
      return li;
    }));
    if (!items.length) list.append(el('li', 'say-item', 'Type something you need to do or remember, then press Plan it.'));

    if (fresh) { pins.forEach((p) => p?.remove()); pins = []; }
    const used = new Map<number, number>();
    slots.forEach((s, i) => {
      const today = s && s.at < LAST * 60 && s.at >= FIRST * 60;
      if (!today) { pins[i]?.remove(); delete pins[i]; return; }
      const pin = pins[i] ?? el('div', 'say-pin', items[i].title);
      const n = used.get(s.at) ?? 0; // two things at once sit side by side
      used.set(s.at, n + 1);
      pin.style.top = `calc(var(--row) * ${(s.at - FIRST * 60) / 60})`;
      pin.style.left = n ? '69%' : '38%';
      if (!pin.isConnected) day.append(pin);
      pins[i] = pin;
    });
    slots.forEach((s, i) => { if (s && pins[i]) pins[i].style.right = (used.get(s.at) ?? 0) > 1 && pins[i].style.left === '38%' ? '32%' : '0'; });
  }
  function plan() {
    items = split(input.value, now);
    for (const it of items) if (it.command?.type === 'SetRoutine') routine = { ...routine, sleep: it.command.sleep ?? routine.sleep, wake: it.command.wake ?? routine.wake };
    samples.forEach((s) => s.setAttribute('aria-pressed', String(s.textContent === input.value)));
    render(true);
  }
  root.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); plan(); });
  samples.forEach((s) => s.addEventListener('click', () => { input.value = s.textContent!; plan(); }));
  plan();
});
