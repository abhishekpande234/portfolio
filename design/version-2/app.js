// The editor around the pages: explorer, tabs, search, debugger, terminal, palette, spider.
const D = JSON.parse(document.getElementById('data').textContent);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 640px)');
const ide = $('.ide'), scroller = $('.scroller'), side = $('.side');

const FILES = [
  { id: 'readme', name: 'README.md', ic: 'md', lang: 'Markdown', what: 'Start here' },
  { id: 'snuggle-sync', name: 'snuggle-sync.md', dir: 'projects', ic: 'md', lang: 'Markdown', what: 'Project' },
  { id: 'stet', name: 'stet.md', dir: 'projects', ic: 'md', lang: 'Markdown', what: 'Project' },
  { id: 'carselona', name: 'carselona.md', dir: 'projects', ic: 'md', lang: 'Markdown', what: 'Project' },
  { id: 'experience', name: 'experience.log', ic: 'log', lang: 'Git log', what: 'Where I have worked' },
  { id: 'skills', name: 'pubspec.yaml', ic: 'yaml', lang: 'YAML', what: 'Skills' },
  { id: 'contact', name: 'contact.json', ic: 'json', lang: 'JSON', what: 'Contact' },
  { id: 'resume', name: 'resume.pdf', ic: 'pdf', lang: 'PDF', what: 'Resume' },
];
const file = (id) => FILES.find((f) => f.id === id);
const doc = (id) => $(`.doc[data-file="${id}"]`);
const icon = (f) => `<span class="ic ${f.ic}"></span>`;

/* ---------- Prepare the pages: number the blocks, name the headings ---------- */
const BLOCKS = []; // what Search and the skill references look through
for (const f of FILES) {
  const page = $('.page', doc(f.id));
  [...page.children].forEach((el, i) => { el.classList.add('b'); el.style.setProperty('--i', Math.min(i, 9)); });
  for (const h of $$('h2', page)) if (h.id !== 'work') h.id = `${f.id}-${h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  if (f.id === 'skills') continue;
  for (const el of $$('h1, h2, h3, p, li, td, .step', page)) {
    if (el.closest('.demo') || el.querySelector('p, li')) continue;
    const text = (el.matches('.step') ? `${el.dataset.name}. ${el.dataset.text}` : el.innerText || el.textContent).replace(/\s+/g, ' ').trim();
    if (text) BLOCKS.push({ f, el, text });
  }
}
for (const t of $$('.demo.sys')) for (const b of D.architecture[t.dataset.sys].boxes) BLOCKS.push({ f: file(t.closest('.doc').dataset.file), el: $(`[data-box="${b.id}"]`, t), text: `${b.name}. ${b.what}` });
const find = (re) => BLOCKS.flatMap((b) => { const m = re.exec(b.text); return m ? [{ ...b, at: m.index, len: m[0].length }] : []; });
const snippet = (h, room = 26) => { // cut at whole words
  const before = h.at > room ? h.text.slice(h.at - room, h.at).replace(/^\S*\s/, '… ') : h.text.slice(0, h.at), rest = h.text.slice(h.at + h.len);
  return `${esc(before)}<mark>${esc(h.text.slice(h.at, h.at + h.len))}</mark>${esc(rest.length > 90 ? rest.slice(0, 90).replace(/\s\S*$/, ' …') : rest)}`;
};

/* ---------- Tabs and files ---------- */
let open = ['readme'], active = '';
const scrolls = {};
function show(id, target) {
  if (!file(id)) return;
  const change = id !== active;
  if (change) {
    if (active) scrolls[active] = scroller.scrollTop;
    active = id;
    if (!open.includes(id)) open.push(id);
    if (run && doc(id) !== run.sys.closest('.doc')) stopDebug();
    for (const d of $$('.doc')) { d.hidden = d.dataset.file !== id; d.classList.remove('fresh'); }
    if (!(id in scrolls)) doc(id).classList.add('fresh');
    for (const v of $$('video')) v.pause(); // a hidden film must not keep talking
    scroller.scrollTop = scrolls[id] ?? 0;
    $('.lang').textContent = file(id).lang;
    drawTabs(); drawMap(); if (view === 'explorer') drawSide();
  }
  if (target) { const y = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 40; scroller.scrollTo({ top: y, behavior: calm || change ? 'auto' : 'smooth' }); }
  spy();
}
function drawTabs() {
  $('.tabs').innerHTML = open.map((id) => `<div class="tab" ${id === active ? 'data-on' : ''}><button type="button" role="tab" aria-selected="${id === active}" data-open="${id}">${icon(file(id))}${file(id).name}</button><button type="button" class="x" data-close="${id}" aria-label="Close ${file(id).name}">&times;</button></div>`).join('');
  $('.tab[data-on]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function close(id) {
  const i = open.indexOf(id);
  open = open.filter((x) => x !== id);
  delete scrolls[id];
  if (!open.length) open = ['readme'];
  if (id === active) { const next = open[Math.min(i, open.length - 1)]; active = ''; visit(next); } else drawTabs();
}
// Every page and heading has a #name, so links, the back button and copied addresses all work.
const go = (id) => { if (location.hash !== `#${id}`) location.hash = id; };
let quiet = null; // set when the code has already opened the page itself, so the address change must not scroll it
const visit = (id) => { if (id === active) return; if (location.hash !== `#${id}`) { quiet = id; location.hash = id; } show(id); };
function route() {
  const name = decodeURIComponent(location.hash.slice(1)) || 'readme', skip = quiet === name;
  quiet = null;
  if (skip) return;
  if (file(name)) return show(name, name === active ? $('.page', doc(name)) : null);
  const el = document.getElementById(name);
  if (el?.closest('.doc')) show(el.closest('.doc').dataset.file, el);
}
addEventListener('hashchange', route);
const reveal = (h) => { if (!h.f) return; visit(h.f.id); show(h.f.id, h.el); h.el.animate?.([{ background: 'var(--find)' }, { background: 'transparent' }], 1600); if (phone.matches) toggle('noside', true); };

/* ---------- Side bar ---------- */
let view = 'explorer', term = '';
const svg = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const play = '<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.500v13l11-6.500z"/></svg>';
const VIEWS = [
  ['explorer', 'Explorer', '<path d="M8 3h7l5 5v9H8z"/><path d="M8 7H4v14h11v-4"/>'],
  ['search', 'Search', '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 6 6"/>'],
  ['git', 'Experience', '<circle cx="6" cy="5" r="2.500"/><circle cx="6" cy="19" r="2.500"/><circle cx="18" cy="8" r="2.500"/><path d="M6 7.500v9M18 10.500c0 5-12 2-12 6"/>'],
  ['debug', 'Run a system journey', '<path d="M8 4v7M8 4l12 8-7 4.500"/><circle cx="8" cy="16" r="4"/><path d="M8 12v8M4 16h8M4.500 12.500l1 1M11.500 12.500l-1 1M4.500 19.500l1-1M11.500 19.500l-1-1"/>'],
  ['demos', 'Live demos', '<path d="M4 4h7v7H4zM4 13h7v7H4zM13 13h7v7h-7zM15 3h6v6h-6z"/>'],
];
$('.activity').innerHTML = VIEWS.map(([id, n, d]) => `<button type="button" data-view="${id}" aria-label="${n}">${svg(d)}</button>`).join('')
  + `<button type="button" class="push" data-open="contact" aria-label="Contact">${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>')}</button><button type="button" data-cmd="theme" aria-label="Colour theme">${svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>')}</button>`;
const journeys = Object.entries({ snuggleSync: 'snuggle-sync', stet: 'stet' }).map(([key, id]) => ({ key, id, routes: D.architecture[key].routes }));
const DEMOS = [
  ['Shared canvas', 'Draw on one phone and the other follows.', '[data-file="snuggle-sync"] .canvas-demo'],
  ['Same picture', 'Break the ordering of a drawing, then fix it with the real rule.', '.same'],
  ['Say it once', 'Type a messy sentence and watch it become a plan.', '.say'],
  ['Stet in 60 seconds', 'The film, with chapters and captions.', '[data-file="stet"] .film'],
];
const SIDE = {
  explorer() {
    const row = (f) => `<a class="row ${f.dir ? 'in' : ''}" href="#${f.id}" title="${f.what}" ${f.id === active ? 'aria-current="page"' : ''}>${icon(f)}<span>${f.name}</span></a>`;
    const heads = $$('h2', doc(active));
    return `<h2>Explorer</h2><h3>Portfolio</h3>${row(FILES[0])}<div class="row"><span class="ic dir"></span><span>projects</span></div>${FILES.filter((f) => f.dir).map(row).join('')}${FILES.slice(1).filter((f) => !f.dir).map(row).join('')}
      ${heads.length ? `<nav class="outline" aria-label="On this page"><h3>Outline</h3>${heads.map((h) => `<a class="row" href="#${h.id}"><span>${esc(h.textContent)}</span></a>`).join('')}</nav>` : ''}`;
  },
  search() { return `<h2>Search</h2><input id="find" type="search" placeholder="Try offline, Kotlin or undo" aria-label="Search the portfolio" value="${esc(term)}"><div class="found"></div>`; },
  git() { return `<h2>Experience</h2>${D.jobs.map((j, i) => `<button type="button" class="mini ${i === 1 ? 'z' : ''}" data-go="${j.id}">${esc(j.company)}<span>${esc(j.role)}</span><span>${esc(j.dates)}</span></button>`).join('')}`; },
  debug() {
    const list = journeys.map((j) => `<h3>${file(j.id).name}</h3>${j.routes.map((r, i) => `<button type="button" class="jr" data-journey="${j.key}:${i}" ${run?.key === j.key && run.route === r ? 'aria-current="true"' : ''}>${play}${esc(r.name)}</button>`).join('')}`).join('');
    return `<h2>Run and debug</h2><p>Pick a journey and step through the real system, one hop at a time.</p>${list}${run ? `<h3>Call stack</h3><ol class="stack">${run.route.steps.slice(0, run.i + 1).map((s, k) => `<li class="${k === run.i ? 'now' : ''}">${esc(s.say)}</li>`).reverse().join('')}</ol>` : ''}`;
  },
  demos() { return `<h2>Live demos</h2>${DEMOS.map(([n, t], i) => `<button type="button" class="ex" data-demo="${i}"><strong>${n}</strong><span>${t}</span></button>`).join('')}`; },
};
function drawSide() {
  side.innerHTML = SIDE[view]();
  if (view === 'search') results();
  for (const b of $$('.activity [data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === view && !ide.classList.contains('noside')));
  spy();
}
function results() {
  const box = $('.found', side);
  const q = term.trim();
  const hits = q.length > 1 ? find(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) : [];
  if (q.length < 2) { box.innerHTML = ''; return; }
  const by = FILES.map((f) => [f, hits.filter((h) => h.f === f)]).filter(([, h]) => h.length);
  box.innerHTML = `<p>${hits.length ? `${hits.length} result${hits.length > 1 ? 's' : ''} in ${by.length} file${by.length > 1 ? 's' : ''}` : `Nothing found for “${esc(q)}”. Try a shorter word.`}</p>${by.map(([f, hs]) => `<div class="row">${icon(f)}<span>${f.name}</span></div>${hs.map((h) => `<button type="button" class="hit" data-hit="${hits.indexOf(h)}">${snippet(h, 12)}</button>`).join('')}`).join('')}`;
  box.hits = hits;
}
side.addEventListener('input', (e) => { if (e.target.id === 'find') { term = e.target.value; results(); } });
const toggle = (cls, on) => { ide.classList.toggle(cls, on); drawSide(); };

/* ---------- Where you are: outline, status bar, minimap, thread ---------- */
function spy() {
  const top = scroller.getBoundingClientRect().top + 90;
  const now = $$('h2', doc(active)).filter((h) => h.getBoundingClientRect().top <= top).pop();
  for (const a of $$('.outline .row', side)) a.toggleAttribute('aria-current', !!now && a.hash === `#${now.id}`);
  const f = file(active);
  $('.crumbs').innerHTML = [f.dir, f.name, now?.textContent].filter(Boolean).map(esc).join('<i>&rsaquo;</i>');
  const max = scroller.scrollHeight - scroller.clientHeight;
  const p = max > 0 ? scroller.scrollTop / max : 0;
  $('.spider').style.setProperty('--thread', `${$('.minimap').offsetWidth ? 40 + p * Math.max(0, scroller.clientHeight - 110) : 8}px`);
  const map = $('.minimap'), k = scale();
  $('i', map).style.cssText = `top:${scroller.scrollTop * k}px;height:${scroller.clientHeight * k}px`;
}
const scale = () => Math.min(0.12, scroller.clientHeight / scroller.scrollHeight);
function drawMap() {
  const map = $('.minimap'), k = scale(), base = scroller.getBoundingClientRect().top - scroller.scrollTop;
  if (!map.offsetWidth) return;
  const bars = [];
  for (const el of $$('h1, h2, h3, p, li, .l, tr, canvas, video, .same-phones, .sys-map, .say-body', doc(active))) {
    if (el.matches('.heroweb') || el.closest('.demo') && !el.matches('canvas, video, .same-phones, .sys-map, .say-body')) continue;
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    const left = 8 + ((r.left - scroller.getBoundingClientRect().left) / scroller.clientWidth) * 58, cls = el.matches('h1, h2, h3') ? 'h' : el.matches('canvas, video, div:not(.l)') ? 'd' : '';
    const chars = cls === 'd' ? 1e9 : el.textContent.length * 7, rows = cls ? 1 : Math.max(1, Math.round(r.height / 24));
    for (let i = 0; i < rows; i++) bars.push(`<u class="${cls}" style="top:${(r.top - base + (i * r.height) / rows) * k}px;left:${left}px;width:${Math.max(2, (Math.min(r.width, i === rows - 1 ? chars - i * r.width : r.width) / scroller.clientWidth) * 58)}px;height:${cls ? Math.max(2, r.height * k * 0.8) : 1.5}px"></u>`);
  }
  $$('u', map).forEach((u) => u.remove());
  map.insertAdjacentHTML('afterbegin', bars.join(''));
}
let tick = 0;
scroller.addEventListener('scroll', () => { tick ||= requestAnimationFrame(() => { tick = 0; spy(); }); }, { passive: true });
const sized = new ResizeObserver(() => { drawMap(); spy(); });
sized.observe(scroller); for (const d of $$('.doc')) sized.observe(d);
const jump = (e) => { scroller.scrollTop = (e.clientY - $('.minimap').getBoundingClientRect().top) / scale() - scroller.clientHeight / 2; };
$('.minimap').addEventListener('pointerdown', (e) => { e.currentTarget.setPointerCapture(e.pointerId); jump(e); });
$('.minimap').addEventListener('pointermove', (e) => { if (e.buttons) jump(e); });
let cur;
scroller.addEventListener('pointermove', (e) => {
  const b = e.target.closest('.b');
  if (b !== cur) { cur?.classList.remove('cur'); b?.classList.add('cur'); cur = b; }
  const l = e.target.closest('.l'), el = l ?? b;
  if (el) $('.pos').textContent = `Ln ${[...el.parentElement.children].filter((x) => x.matches(l ? '.l' : '.b')).indexOf(el) + 1}, Col ${Math.max(1, Math.round((e.clientX - el.getBoundingClientRect().left - 64) / 7.8) + 1)}`;
});

/* ---------- Flows light up one step at a time ---------- */
for (const f of $$('.flow')) {
  const steps = $$('li', f);
  const lit = (n) => steps.forEach((s, i) => s.classList.toggle('lit', i <= n));
  steps.forEach((s, i) => { s.addEventListener('pointerenter', () => { clearInterval(f.t); lit(i); }); s.addEventListener('focus', () => { clearInterval(f.t); lit(i); }); });
  if (calm) { lit(9); continue; }
  const seen = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; seen.disconnect(); let i = 0; f.t = setInterval(() => { lit(i++); if (i >= steps.length) clearInterval(f.t); }, 650); }, { threshold: 0.6 });
  seen.observe(f);
}

/* ---------- abhishek.dart: run it ---------- */
const dart = $('[data-dart]'), steps = $$('.step', dart), runBtn = $('[data-run]');
let runT;
function runDart() {
  clearInterval(runT);
  let i = -1;
  runBtn.textContent = 'Running';
  const next = () => {
    steps.forEach((s, k) => s.classList.toggle('now', k === i + 1));
    if (++i < steps.length) print(`<span class="ok">✓</span> ${steps[i].dataset.name}. ${steps[i].dataset.text}`);
    else { clearInterval(runT); runBtn.textContent = 'Run again'; }
  };
  print('dart run abhishek.dart'); next(); runT = setInterval(next, 1100);
}
runBtn.addEventListener('click', runDart);

/* ---------- System maps and the debugger ---------- */
let run = null; // the journey being stepped through
const NS = 'http://www.w3.org/2000/svg';
const maps = {};
for (const sys of $$('.demo.sys')) {
  const key = sys.dataset.sys, A = D.architecture[key], map = $('.sys-map', sys), wires = $('.sys-wires', sys), say = $('.sys-say', sys);
  const boxes = $$('[data-box]', sys), byId = new Map(boxes.map((b) => [b.dataset.box, b]));
  let paths = [];
  const rect = (id) => { const m = map.getBoundingClientRect(), r = byId.get(id).getBoundingClientRect(); return { l: r.left - m.left, r: r.right - m.left, t: r.top - m.top, b: r.bottom - m.top, x: (r.left + r.right) / 2 - m.left, y: (r.top + r.bottom) / 2 - m.top }; };
  const wire = () => {
    const lit = paths.map((p) => p.classList.contains('on'));
    paths = A.links.map(([from, to], i) => {
      const a = rect(from), b = rect(to), p = document.createElementNS(NS, 'path');
      let d;
      if (Math.abs(a.x - b.x) < 8) {
        const [up, low] = a.y < b.y ? [a, b] : [b, a];
        const between = A.boxes.some((k) => { const r = rect(k.id); return Math.abs(r.x - a.x) < 8 && r.y > up.y + 1 && r.y < low.y - 1; });
        d = between ? `M${up.r} ${up.y}C${up.r + 24} ${up.y} ${low.r + 24} ${low.y} ${low.r} ${low.y}` : `M${up.x} ${up.b}L${low.x} ${low.t}`;
      } else {
        const right = b.x > a.x, [x1, x2] = right ? [a.r, b.l] : [a.l, b.r], o = right ? -5 : 5, mid = (x1 + x2) / 2;
        d = `M${x1} ${a.y + o}C${mid} ${a.y + o} ${mid} ${b.y + o} ${x2} ${b.y + o}`;
      }
      p.setAttribute('d', d); if (lit[i]) p.classList.add('on');
      return p;
    });
    wires.replaceChildren(...paths);
  };
  const light = (ids, main, spokes) => {
    sys.toggleAttribute('data-focus', ids.length > 0);
    boxes.forEach((b) => { b.classList.toggle('on', ids.includes(b.dataset.box)); b.classList.toggle('main', b.dataset.box === main); });
    A.links.forEach(([a, b], i) => paths[i]?.classList.toggle('on', spokes ? a === main || b === main : ids.includes(a) && ids.includes(b)));
  };
  // A dot travels each wire of the current step, in the direction of the journey.
  const pulse = (ids) => {
    if (calm || !wires.getClientRects().length) return;
    ids.slice(1).forEach((id, k) => {
      const i = A.links.findIndex(([a, b]) => (a === ids[k] && b === id) || (b === ids[k] && a === id));
      if (i < 0) return;
      const path = paths[i], len = path.getTotalLength(), r = rect(ids[k]);
      const gap = (p) => Math.hypot(Math.max(r.l - p.x, 0, p.x - r.r), Math.max(r.t - p.y, 0, p.y - r.b));
      const forward = gap(path.getPointAtLength(0)) <= gap(path.getPointAtLength(len)), dot = document.createElementNS(NS, 'circle'), t0 = performance.now() + k * 550;
      dot.setAttribute('r', '4'); wires.append(dot);
      const move = (now) => { const t = Math.min(1, Math.max(0, (now - t0) / 550)), p = path.getPointAtLength(len * (forward ? t : 1 - t)); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.style.opacity = now < t0 ? 0 : 1; if (t < 1 && dot.isConnected) requestAnimationFrame(move); else dot.remove(); };
      requestAnimationFrame(move);
    });
  };
  const idle = () => { light([], null); say.innerHTML = '<p>Point at a box to see what it does, or run a journey to step through it.</p>'; };
  const inspect = (id) => {
    if (run?.key === key) stopDebug();
    const box = A.boxes.find((b) => b.id === id), near = A.links.filter((l) => l.includes(id)).map(([a, b]) => (a === id ? b : a));
    light([id, ...near], id, true);
    say.innerHTML = `<p><strong>${esc(box.name)}</strong></p><p>${esc(box.what)}</p>`;
  };
  boxes.forEach((b) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && run?.key !== key) inspect(b.dataset.box); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) inspect(b.dataset.box); });
    b.addEventListener('click', () => inspect(b.dataset.box));
  });
  $$('[data-route]', sys).forEach((b, i) => b.addEventListener('click', () => startDebug(key, i)));
  const watch = new ResizeObserver(wire); watch.observe(map); document.fonts?.ready.then(wire);
  maps[key] = { sys, light, pulse, idle, say };
  idle();
}
const bar = $('.debugbar');
const tool = (k, label, d) => `<button type="button" data-dbg="${k}" class="${k}" aria-label="${label}" title="${label}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg></button>`;
function startDebug(key, i) {
  stopDebug();
  const m = maps[key], id = m.sys.closest('.doc').dataset.file;
  visit(id);
  run = { key, i: 0, route: D.architecture[key].routes[i], sys: m.sys, playing: !calm };
  m.sys.dataset.debug = ''; ide.classList.add('debugging'); $('.dbg').hidden = false; bar.hidden = false;
  $$('[data-route]', m.sys).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  show(id, m.sys);
  view = 'debug'; if (phone.matches) ide.classList.add('noside');
  print(`debug "${esc(run.route.name)}"`);
  step(0); clock();
}
const clock = () => { clearInterval(run?.t); if (run?.playing) run.t = setInterval(() => { if (run.i < run.route.steps.length - 1) step(run.i + 1); else { run.playing = false; clock(); tools(); } }, 2800); };
function tools() {
  bar.innerHTML = (run.playing ? tool('pause', 'Pause', '<path d="M5 3v10M11 3v10"/>') : tool('play', 'Continue', '<path d="M4 2.500v11l9-5.500z"/>'))
    + tool('back', 'Step back', '<path d="M3 5.500C6 1.500 11 2.500 13 7M3 2v3.500h3.500"/><circle cx="8" cy="12" r="1.500"/>') + tool('next', 'Step over', '<path d="M13 5.500C10 1.500 5 2.500 3 7M13 2v3.500H9.500"/><circle cx="8" cy="12" r="1.500"/>')
    + tool('again', 'Restart', '<path d="M13 8a5 5 0 1 1-1.500-3.500M12.500 1.500v3.200H9.300"/>') + tool('stop', 'Stop', '<path d="M3.500 3.500h9v9h-9z"/>') + `<span>Step ${run.i + 1} of ${run.route.steps.length}</span>`;
}
function step(i) {
  const n = run.route.steps.length; run.i = Math.max(0, Math.min(n - 1, i));
  const m = maps[run.key], s = run.route.steps[run.i];
  m.say.innerHTML = `<ol>${run.route.steps.map((x, k) => `<li class="${k === run.i ? 'now' : ''}"><button type="button" data-step="${k}" ${k === run.i ? 'aria-current="step"' : ''}>${esc(x.say)}</button></li>`).join('')}</ol>`;
  m.light(s.at, s.at.at(-1)); m.pulse(s.at); tools(); drawSide();
}
function stopDebug() {
  if (!run) return;
  clearInterval(run.t); const m = maps[run.key]; delete m.sys.dataset.debug; $$('[data-route]', m.sys).forEach((b) => b.setAttribute('aria-pressed', 'false')); run = null;
  ide.classList.remove('debugging'); $('.dbg').hidden = true; bar.hidden = true; m.idle(); if (view === 'debug') drawSide();
}
bar.addEventListener('click', (e) => {
  const k = e.target.closest('[data-dbg]')?.dataset.dbg; if (!k) return;
  if (k === 'stop') return stopDebug();
  if (k === 'pause') run.playing = false;
  if (k === 'play') { run.playing = true; if (run.i === run.route.steps.length - 1) step(0); }
  if (k === 'next' || k === 'back') { run.playing = false; step(run.i + (k === 'next' ? 1 : -1)); }
  if (k === 'again') { run.playing = !calm; step(0); }
  clock(); tools(); $(`[data-dbg="${k === 'pause' ? 'play' : k === 'play' ? 'pause' : k}"]`, bar)?.focus();
});

/* ---------- Skills: find references, for real ---------- */
const WORDS = { 'BLoC/Cubit': 'BLoC|Cubit', 'Repository pattern': 'repositor(?:y|ies)', 'Dependency injection': 'dependency injection', 'Modular architecture': 'feature-first|modular|module', REST: '\\bREST\\b', WebSockets: 'WebSocket', 'Offline support': 'offline|no signal', Caching: 'caching', FCM: 'FCM|push message|silent push', Analytics: 'analytics', Localization: 'locali[sz]ation|two languages', 'Method and Event Channels': 'Event Channels', 'Performance profiling': 'profil', 'Git and GitHub': 'GitHub', 'Play Store and App Store releases': 'store release|Play Store and App Store|iOS releases|hotfixes' };
const refs = $('.refs');
function reference(name) {
  const hits = find(new RegExp(WORDS[name] ?? name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')).slice(0, 14);
  $$('.skill').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skill === name)));
  refs.hits = hits;
  refs.innerHTML = `<p>${esc(name)}</p>${hits.length ? FILES.filter((f) => hits.some((h) => h.f === f)).map((f) => `<h4>${f.name}</h4>${hits.map((h, i) => (h.f === f ? `<button type="button" class="hit" data-ref="${i}">${snippet(h, 44)}</button>` : '')).join('')}`).join('') : '<p>Part of my daily work. No page here writes about it yet.</p>'}`;
}
for (const b of $$('.skill')) { b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') reference(b.dataset.skill); }); b.addEventListener('focus', () => reference(b.dataset.skill)); b.addEventListener('click', () => reference(b.dataset.skill)); }
reference('BLoC/Cubit');

/* ---------- Problems: the honest list from "What I would improve" ---------- */
const PROBLEMS = [
  ['snuggle-sync', 'Chunk sizes are starting values, not tuned on real devices yet', /I have not tuned them/],
  ['snuggle-sync', 'The Clear button shows for people the server will refuse', /The Clear button is visible/],
  ['snuggle-sync', "The push that refreshes a partner's widget is not deployed yet", /not deployed yet/],
  ['stet', 'The rules still miss 2 of 16 test sentences', /still miss two/],
  ['stet', 'Gemini Nano is not measured yet, it needs a supported phone', /Gemini Nano reports/],
].map(([id, text, re]) => ({ id, text, hit: BLOCKS.find((b) => b.f.id === id && re.test(b.text)) }));
$('.ptabs b').textContent = PROBLEMS.length;
$('.cnt').innerHTML = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linejoin="round" aria-hidden="true"><path d="M8 2 1.500 13.500h13zM8 6.500v3.500M8 11.500v.500"/></svg>${PROBLEMS.length} known issues`;
$('.probs').innerHTML = ['snuggle-sync', 'stet'].map((id) => `<div class="row">${icon(file(id))}<span>${file(id).name}</span></div>${PROBLEMS.map((p, i) => (p.id === id ? `<button type="button" class="prob" data-prob="${i}">${esc(p.text)}</button>` : '')).join('')}`).join('');
function panel(name) { ide.classList.remove('nopanel'); $('.term').hidden = name !== 'terminal'; $('.probs').hidden = name !== 'problems'; $$('[data-panel]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.panel === name))); }

/* ---------- Terminal ---------- */
const out = $('.out'), cmd = $('#cmd');
function print(html) { out.insertAdjacentHTML('beforeend', `<div>${html}</div>`); while (out.children.length > 80) out.firstChild.remove(); $('.term').scrollTop = 1e6; }
const run1 = (c) => `<button type="button" data-type="${c}">${c}</button>`;
const COMMANDS = {
  help: () => `Try ${['ls', 'open stet', 'whoami', 'run', 'debug', 'theme', 'web', 'contact', 'clear'].map(run1).join('  ')}`,
  ls: () => FILES.map((f) => `<button type="button" data-type="open ${f.name}">${f.dir ? f.dir + '/' : ''}${f.name}</button>`).join('  '),
  whoami: () => 'You are a visitor. I am Abhishek, a Flutter developer in Bengaluru. 4+ years, Android and iOS.',
  open: (a) => { const f = FILES.find((x) => x.name === a || x.id === a || x.name.startsWith(a)); if (!a || !f) return `No file called “${esc(a)}”. ${run1('ls')} shows them all.`; go(f.id); return `Opened ${f.name}`; },
  run: () => { visit('readme'); setTimeout(runDart, 60); return ''; },
  debug: () => { startDebug('snuggleSync', 0); return ''; },
  theme: () => { const i = SKINS.findIndex(([id]) => id === skin()); setSkin(SKINS[(i + 1) % SKINS.length][0]); return `Theme: ${$('.skin').textContent}`; },
  web: () => { arm(true); return 'Web-shooter armed. Click on the page. Esc to stop.'; },
  contact: () => { go('contact'); return D.email; },
  clear: () => { out.textContent = ''; return ''; },
};
const past = []; let at = 0;
function type(text) {
  const [name, ...rest] = text.trim().split(/\s+/);
  if (!name) return;
  past.push(text); at = past.length;
  print(`<span style="color:var(--t)">visitor@bengaluru %</span> ${esc(text)}`);
  const c = Object.hasOwn(COMMANDS, name.toLowerCase()) && COMMANDS[name.toLowerCase()];
  const r = c ? c(rest.join(' ').replace(/^projects\//, '')) : `Command not found: ${esc(name)}. ${run1('help')} lists what works.`;
  if (r) print(r);
}
$('.term form').addEventListener('submit', (e) => { e.preventDefault(); type(cmd.value); cmd.value = ''; });
cmd.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); cmd.value = past[at] ?? ''; } });
$('.term').addEventListener('click', (e) => { if (!e.target.closest('button') && !String(getSelection())) cmd.focus(); });

/* ---------- Palette, themes, versions ---------- */
const SKINS = [['dark', 'Dark'], ['light', 'Light'], ['neighbour', 'Friendly neighbourhood']];
const skin = () => document.documentElement.dataset.skin;
function setSkin(id) {
  const r = document.documentElement; r.dataset.skin = id; $('.skin').textContent = SKINS.find(([k]) => k === id)?.[1] ?? 'Dark';
  r.setAttribute('data-theme', r.getAttribute('data-theme') ?? ''); // the hero web redraws when this attribute is written
  try { localStorage.setItem('v2-skin', id); } catch {}
}
const pal = $('.palette'), q = $('#q'), list = $('ul', pal);
const isMac = /Mac|iPhone|iPad/.test(navigator.platform), key = isMac ? '⌘' : 'Ctrl+';
$('.center kbd').textContent = `${key}K`;
const everything = () => [
  ...FILES.map((f) => ({ html: icon(f), t: f.name, note: f.what, do: () => go(f.id) })),
  { t: 'Colour theme', note: 'Command', do: () => ask('theme') }, { t: 'Switch version', note: 'Command', do: () => ask('versions') },
  { t: 'Toggle terminal', note: `Ctrl+\``, do: () => act('panel') }, { t: 'Toggle side bar', note: `${key}B`, do: () => act('sidebar') }, { t: 'Shoot a web', note: 'Command', do: () => arm(true) },
  ...journeys.flatMap((j) => j.routes.map((r, i) => ({ t: `Debug: ${r.name}`, note: file(j.id).name, do: () => startDebug(j.key, i) }))),
  ...DEMOS.map(([n], i) => ({ t: `Demo: ${n}`, note: 'Live demo', do: () => demo(i) })),
  ...$$('.doc h2').map((h) => ({ t: h.textContent, note: file(h.closest('.doc').dataset.file).name, do: () => go(h.id) })),
];
const LISTS = {
  theme: () => SKINS.map(([id, n]) => ({ t: n, note: id === skin() ? 'Current' : '', do: () => setSkin(id) })),
  versions: () => [{ t: 'version-2', note: 'This design', do: () => {} }, { t: 'main', note: 'Version 1, live now', href: D.live, do: () => {} }],
};
let items = [], shown = [], pick = 0;
function ask(kind) { items = kind ? LISTS[kind]() : everything(); q.value = ''; q.placeholder = { theme: 'Choose a colour theme', versions: 'Choose a version to look at' }[kind] ?? 'Type a page, a section or a command'; if (!pal.open) pal.showModal(); filter(); q.focus(); }
function filter() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  shown = items.filter((i) => words.every((w) => `${i.t} ${i.note}`.toLowerCase().includes(w))).slice(0, 40); pick = 0; paint();
}
const paint = () => { list.innerHTML = shown.length ? shown.map((i, k) => `<li role="option" aria-selected="${k === pick}" data-k="${k}">${i.html ?? ''}${i.href ? `<a href="${i.href}" target="_blank" rel="noopener">${esc(i.t)}</a>` : `<span>${esc(i.t)}</span>`}<small>${esc(i.note)}</small></li>`).join('') : '<li>No match. Try “stet”, “theme” or “debug”.</li>'; $('[aria-selected="true"]', list)?.scrollIntoView({ block: 'nearest' }); };
const choose = (k) => { const i = shown[k]; if (!i) return; if (i.href) $('a', list.children[k]).click(); pal.close(); i.do(); };
q.addEventListener('input', filter);
q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % (shown.length || 1); paint(); } if (e.key === 'Enter') { e.preventDefault(); choose(pick); } });
list.addEventListener('click', (e) => { const li = e.target.closest('[data-k]'); if (!li) return; if (e.target.closest('a')) pal.close(); else choose(+li.dataset.k); });
pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });

/* ---------- Spider and webs ---------- */
const spider = $('.spider button'), webs = $('.webs'), toast = $('.toast');
let armed = false, toastT;
const tell = (t) => { toast.textContent = t; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 4200); };
function arm(on) { armed = on; ide.classList.toggle('armed', on); spider.setAttribute('aria-pressed', String(on)); tell(on ? 'Web-shooter armed. Click anywhere on the page. Esc to stop.' : 'Thwip. Back to Flutter.'); }
spider.addEventListener('click', (e) => { e.stopPropagation(); arm(!armed); });
function shoot(x, y) {
  const r = spider.getBoundingClientRect(), g = document.createElementNS(NS, 'g'), p = document.createElementNS(NS, 'path'), R = 30;
  const pt = (i, d) => { const a = (i / 8) * Math.PI * 2; return `${x + Math.cos(a) * d} ${y + Math.sin(a) * d}`; };
  let d = `M${r.left + r.width / 2} ${r.top + r.height / 2}L${x} ${y}`;
  for (let i = 0; i < 8; i++) d += `M${x} ${y}L${pt(i, R)}`;
  for (const k of [12, 23]) for (let i = 0; i <= 8; i++) d += `${i ? 'L' : 'M'}${pt(i, k * (i % 2 ? 0.86 : 1))}`;
  p.setAttribute('d', d); g.append(p); webs.append(g); setTimeout(() => g.remove(), 5000);
}
scroller.addEventListener('click', (e) => { if (armed && !e.target.closest('a, button, input, canvas[data-pad], video')) shoot(e.clientX, e.clientY); });
const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']; let konami = 0;

/* ---------- One place for clicks and keys ---------- */
const demo = (i) => { const el = $(DEMOS[i][2]), id = el.closest('.doc').dataset.file; visit(id); show(id, el); if (phone.matches) toggle('noside', true); };
function act(k) {
  if (k === 'palette') ask();
  if (k === 'theme' || k === 'versions') ask(k);
  if (k === 'sidebar') toggle('noside');
  if (k === 'panel') { if (ide.classList.toggle('nopanel')) return; panel('terminal'); cmd.focus(); }
  if (k === 'problems') panel('problems');
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-cmd], [data-view], [data-open], [data-close], [data-go], [data-journey], [data-demo], [data-hit], [data-ref], [data-prob], [data-panel], [data-type], [data-step], [data-copy], .side a');
  if (!t) return;
  const d = t.dataset;
  if (d.cmd) act(d.cmd);
  else if (d.view) { const same = view === d.view && !ide.classList.contains('noside'); view = d.view; toggle('noside', same); if (view === 'search' && !same) $('#find').focus(); }
  else if (d.open) go(d.open);
  else if (d.close) close(d.close);
  else if (d.go) { go(d.go); route(); }
  else if (d.journey) { const [k, i] = d.journey.split(':'); startDebug(k, +i); }
  else if (d.demo) demo(+d.demo);
  else if (d.hit) reveal($('.found').hits[+d.hit]);
  else if (d.ref) reveal(refs.hits[+d.ref]);
  else if (d.prob) reveal(PROBLEMS[+d.prob].hit);
  else if (d.panel) panel(d.panel);
  else if (d.type) type(d.type);
  else if (d.step) { run.playing = false; clock(); step(+d.step); $(`[data-step="${d.step}"]`)?.focus(); }
  else if (d.copy) navigator.clipboard.writeText(d.copy).then(() => tell('Address copied.'), () => tell(`Copying is blocked here. The address is ${d.copy}`));
  if (t.matches('.side a') && phone.matches) toggle('noside', true);
});
// Pressing the link of the page you are on should still take you there.
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) { e.preventDefault(); route(); } });
document.addEventListener('keydown', (e) => {
  const mod = isMac ? e.metaKey : e.ctrlKey, k = e.key.toLowerCase();
  if (mod && (k === 'k' || k === 'p')) { e.preventDefault(); ask(); }
  else if (mod && k === 'b') { e.preventDefault(); act('sidebar'); }
  else if (e.ctrlKey && e.key === '`') { e.preventDefault(); act('panel'); }
  else if (e.key === 'Escape' && armed) arm(false);
  if (e.target.closest('input')) return;
  konami = e.key === CODE[konami] ? konami + 1 : e.key === CODE[0] ? 1 : 0;
  if (konami === CODE.length) { konami = 0; setSkin('neighbour'); for (let i = 0; i < 9; i++) setTimeout(() => shoot(Math.random() * innerWidth, Math.random() * innerHeight), i * 90); tell('With great power comes great state management.'); }
});

/* ---------- Start ---------- */
setSkin(SKINS.some(([id]) => id === skin()) ? skin() : 'dark');
if (phone.matches) ide.classList.add('noside');
if (innerWidth < 1000 || innerHeight < 720) ide.classList.add('nopanel');
print(`Welcome. This is a working terminal. Type a command or press one: ${['help', 'open stet', 'debug', 'theme'].map(run1).join('  ')}`);
route(); if (!active) show('readme');
drawSide();
if (active === 'readme' && !calm) setTimeout(runDart, 900);
