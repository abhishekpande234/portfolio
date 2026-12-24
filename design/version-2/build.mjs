// Builds the version 2 design prototype. Text comes from the site's own content files and the demos
// reuse the site's own scripts, so the prototype can't drift from the real words or rules.
//   node design/version-2/build.mjs [output folder]
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import yaml from 'js-yaml';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const out = path.resolve(process.argv[2] ?? path.join(here, 'dist'));
const LIVE = 'https://abhishekpande.vercel.app';
await mkdir(out, { recursive: true });

const load = async (file) => {
  const r = await build({ entryPoints: [path.join(root, file)], bundle: true, write: false, format: 'esm' });
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const { person, experience, education, skills, about } = await load('src/site.ts');
const architecture = await load('src/data/architecture.ts');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---------- Demo markup (the scripts are the site's own) ---------- */
const canvasDemo = () => `<figure class="demo canvas-demo" data-canvas-demo>
  <div class="pads">${[['a', 'Your phone'], ['b', 'Their phone']].map(([id, label]) => `<div class="pad"><canvas data-pad="${id}" role="img" aria-label="Drawing area on ${label.toLowerCase()}. Strokes also appear on the other phone."></canvas><span>${label}</span></div>`).join('')}</div>
  <figcaption>Draw on either phone. The other one follows. <button type="button" class="btn quiet" data-clear>Clear</button></figcaption></figure>`;
const same = `<figure class="demo same" data-same aria-label="Demo: two phones receive the same strokes in a different order">
  <div class="same-bar" role="group" aria-label="How to paint"><button type="button" class="pill" data-mode="arrival" aria-pressed="true">Paint as they arrive</button><button type="button" class="pill" data-mode="rule" aria-pressed="false">Use the Snuggle Sync rule</button></div>
  <div class="same-phones">${['Your phone', 'Their phone'].map((l, i) => `<div class="same-phone"><svg viewBox="0 0 200 200" role="img" aria-label="${l}: the picture so far" data-screen="${i}"></svg><p class="same-label">${l}</p><p class="same-order">Arrived <span data-order="${i}"></span></p></div>`).join('')}<p class="same-verdict" data-verdict aria-live="polite"></p></div>
  <div class="same-bar"><button type="button" class="pill" data-send>Send again over a bad network</button><button type="button" class="pill" data-undo aria-pressed="false">Undo the blue stroke</button></div></figure>`;
const samples = ['Call mom, pay the electricity bill and buy milk', 'Dentist today at 4 and my passport is in the blue bag', 'Remind me to stretch at 2 am', 'Salt and pepper are in the top drawer', 'Parked at B2, slot 14'];
const say = `<figure class="demo say" data-say aria-label="Demo: say one sentence and see how Stet plans it">
  <form class="say-form"><label for="say-input">Say one sentence to Stet</label><div class="say-row"><input id="say-input" type="text" value="${samples[0]}" autocomplete="off" maxlength="160" enterkeyhint="go"><button type="submit" class="btn">Plan it</button></div></form>
  <div class="say-samples" role="group" aria-label="Try one of these">${samples.map((s) => `<button type="button" class="pill" data-sample>${s}</button>`).join('')}</div>
  <div class="say-body"><ol class="say-items" data-items aria-live="polite"></ol><div><p class="say-day-name"><strong>Your Wednesday</strong> Press an hour to make it busy.</p><div class="say-day" data-day role="group" aria-label="Your day. Press an hour to mark it busy or free."></div></div></div></figure>`;
const parts = [[0, 'The problem'], [9.2, 'Remember and ask'], [18.2, 'One sentence, three tasks'], [25.2, 'Finds a free slot'], [32.2, 'Native and offline'], [44.2, 'What comes next']];
const film = (chapters) => `<div class="demo film" data-film><div class="film-frame">
  <video playsinline preload="none" poster="stet-poster.jpg" width="1920" height="1080" aria-label="Stet in 60 seconds. A film with voiceover and captions."><source src="stet-demo.mp4" type="video/mp4"><track kind="captions" src="stet-demo.en.vtt" srclang="en" label="English"></video>
  <button type="button" class="film-play"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.500v11l9-5.500z"/></svg>Watch, 60 seconds<span class="sr">: the Stet film, with sound</span></button></div>
  ${chapters ? `<div class="film-chapters" role="group" aria-label="Jump to a part of the film">${parts.map(([t, n]) => `<button type="button" class="film-chapter" data-t="${t}"><span class="film-bar" aria-hidden="true"><i></i></span><span class="film-time">0:${String(Math.floor(t)).padStart(2, '0')}</span> ${n}</button>`).join('')}</div>` : ''}</div>`;

const flow = (steps) => `<ol class="flow">${steps.map((s) => `<li tabindex="0"><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></li>`).join('')}</ol>`;
const sys = (key) => {
  const a = architecture[key];
  return `<figure class="demo sys" data-sys="${key}" aria-label="${esc(a.label)}">
  <div class="sys-run"><span>Run a journey through the system:</span>${a.routes.map((r, i) => `<button type="button" class="pill" data-route="${i}"><svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1.500v13l11-6.500z"/></svg>${esc(r.name)}</button>`).join('')}</div>
  <div class="sys-map"><svg class="sys-wires" aria-hidden="true"></svg>${a.columns.map((c, i) => `<div class="sys-col"><p><strong>${esc(c.name)}</strong><span>${esc(c.note)}</span></p>${a.boxes.filter((b) => b.col === i).map((b) => `<button type="button" data-box="${b.id}">${esc(b.name)}</button>`).join('')}</div>`).join('')}</div>
  <div class="sys-say" aria-live="polite"></div></figure>`;
};

/* ---------- Case studies, straight from the content collection ---------- */
const md = await createMarkdownProcessor({ syntaxHighlight: false });
const study = async (file) => {
  const raw = await readFile(path.join(root, 'src/content/projects', file), 'utf8');
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  const d = yaml.load(front);
  const key = file.startsWith('snuggle') ? 'snuggleSync' : 'stet';
  const text = body.replace(/^import .*$/gm, '')
    .replace(/<div class="wide"[^>]*>\s*(<\w+[^>]*\/>)\s*<\/div>/g, '$1')
    .replace(/^<(\w+)[^>]*\/>$/gm, '<div data-slot="$1"></div>');
  const slots = { CanvasDemo: canvasDemo(), SamePicture: same, SayOnce: say, StetVideo: film(true), SystemDiagram: sys(key) };
  let html = (await md.render(text)).code.replace(/<div data-slot="(\w+)"><\/div>/g, (_, n) => slots[n]);
  html = html.replace(/<table>/g, '<div class="scroll"><table>').replace(/<\/table>/g, '</table></div>');
  const id = file.replace(/\.mdx?$/, '');
  const head = `<h1>${esc(d.title)}</h1><p class="lead">${esc(d.summary)}</p>
    <p class="meta">${esc(d.kind)} project. ${esc(d.stack)}. ${esc(d.role)}${d.links ? ' ' + d.links.map((l) => ext(l.href, l.label)).join(' ') : ''}</p>
    ${d.only ? `<p class="only"><mark>${esc(d.only)}</mark></p>` : ''}${d.flow ? flow(d.flow) : ''}`;
  return { id, d, page: head + html };
};
const [snuggle, stet, carselona] = await Promise.all(['snuggle-sync.mdx', 'stet.mdx', 'carselona.md'].map(study));

/* ---------- README ---------- */
const owns = [
  ['Requirements', 'What are we building, and for whom.', '<i class="k">final</i> brief = <i class="k">await</i> <i class="f">requirements</i>(idea);'],
  ['Architecture', 'Clean Architecture, BLoC/Cubit, repositories.', '<i class="k">final</i> plan = <i class="f">architecture</i>(brief);'],
  ['Build', 'Flutter for Android and iOS, native bridges when needed.', '<i class="k">final</i> app = <i class="k">await</i> <i class="f">build</i>(plan);'],
  ['Store release', 'Builds, versioning, Play Store and App Store.', '<i class="k">await</i> <i class="f">storeRelease</i>(app);'],
  ['Monitoring', 'Crashlytics, rollouts and hotfixes.', '<i class="f">monitoring</i>(app);'],
];
const line = (html, cls = '', attr = '') => `<div class="l ${cls}" ${attr}><span>${html || '&nbsp;'}</span></div>`;
const dart = [
  line('<i class="k">class</i> <i class="t">Abhishek</i> <i class="k">extends</i> <i class="t">FlutterDeveloper</i> {'),
  line(`  <i class="k">final</i> <i class="v">city</i> = <i class="s">'${person.city}'</i>;`),
  line(`  <i class="k">final</i> <i class="v">years</i> = <i class="s">'4+'</i>;`),
  line(`  <i class="k">final</i> <i class="v">platforms</i> = [<i class="s">'Android'</i>, <i class="s">'iOS'</i>];`),
  line(''),
  `<div class="lens"><button type="button" data-run>Run</button><span>What I own, end to end</span></div>`,
  line('  <i class="t">Future</i>&lt;<i class="t">App</i>&gt; <i class="f">own</i>(<i class="t">Idea</i> idea) <i class="k">async</i> {'),
  ...owns.flatMap(([n, t, c]) => [line(`<i class="c">// ${esc(t)}</i>`, 'note'), line(`    ${c}`, 'step', `data-name="${n}" data-text="${esc(t)}"`)]),
  line('    <i class="k">return</i> app;'), line('  }'), line('}'),
].join('');
const row = (p, visual, file) => `<section class="proj"><div><h3><a href="#${p.id}">${esc(p.d.title)}</a></h3><p>${esc(p.d.summary)}</p>${p.d.only ? `<p class="only"><mark>${esc(p.d.only)}</mark></p>` : '<p>Manage subscriptions, see upcoming cleanings, tell the service when you will not be home, and report an issue.</p>'}<p class="meta">${esc(p.d.stack)}. ${esc(p.d.note)}</p><p><a class="file" href="#${p.id}">Open ${file}</a>${p.d.links ? p.d.links.map((l) => ext(l.href, l.label)).join('') : ''}</p></div><div>${visual}</div></section>`;
const stops = [['Plan', 'Pick a subscription'], ['Upcoming', 'See who comes and when'], ['Away', 'Skip a day without a call'], ['Report', 'Raise an issue']];
const readme = `<div class="hero"><canvas class="heroweb" data-hero-web aria-hidden="true"></canvas><div class="intro">
    <p class="hello">Your friendly neighbourhood Flutter dev in ${person.city}</p><h1>${person.name}</h1><p class="role">Flutter developer / mobile product engineer.</p><p>${person.pitch}</p>
    <p class="acts"><a class="btn" href="#work">See my work</a><a class="btn quiet" href="#resume">Resume</a></p></div>
    <div class="group"><div class="gtab"><span class="ic dart"></span>abhishek.dart</div><div class="code" data-dart>${dart}</div></div></div>
  <h2 id="work">Selected projects</h2>
  ${row(snuggle, canvasDemo(), 'snuggle-sync.md')}${row(stet, film(false), 'stet.md')}${row(carselona, `<ul class="stops">${stops.map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join('')}</ul>`, 'carselona.md')}
  <h2>About</h2><p>${esc(about)}</p>
  <h2>Contact</h2><p>Want to talk Flutter? Email me at <a href="mailto:${person.email}">${person.email}</a>, or find me on ${ext(person.linkedin, 'LinkedIn')} and ${ext(person.github, 'GitHub')}.</p>`;

/* ---------- Experience, skills, contact, resume ---------- */
const lane = (kind) => ({
  main: '<svg viewBox="0 0 40 100" preserveAspectRatio="none"><path class="a" d="M10 0V100"/></svg><b class="dot"></b>',
  first: '<svg viewBox="0 0 40 100" preserveAspectRatio="none"><path class="a" d="M10 8V100"/></svg><b class="dot"></b>',
  side: '<svg viewBox="0 0 40 100" preserveAspectRatio="none"><path class="a" d="M10 0V100"/><path class="z" d="M10 0C10 14 28 6 28 20V80C28 94 10 86 10 100"/></svg><b class="dot alt"></b>',
  last: '<svg viewBox="0 0 40 100" preserveAspectRatio="none"><path class="a" d="M10 0V20"/></svg><b class="dot"></b>',
})[kind];
const job = (j, i) => `<section class="commit" id="${slug(j.company)}"><div class="lane" aria-hidden="true">${lane(i === 0 ? 'first' : i === 1 ? 'side' : 'main')}</div><div><h2>${esc(j.role)}, ${esc(j.company)}</h2><p class="meta">${esc(j.dates)}, ${esc(j.place)}${i === 0 ? ' <span class="ref">current</span>' : i === 1 ? ' <span class="ref z">freelance</span>' : ''}</p><ul>${j.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>${j.apps ? `<p>${esc(j.apps.label)} on ${ext(j.apps.play, 'Play Store')} and ${ext(j.apps.apple, 'App Store')}</p>` : ''}</div></section>`;
const log = `<h1>Experience</h1><p class="lead">My work as a commit graph, newest first. The side branch is freelance work that overlapped with a full-time job.</p>${experience.map(job).join('')}
  <section class="commit"><div class="lane" aria-hidden="true">${lane('main')}</div><div><h2>Education</h2><p>${education[0].degree}, ${esc(education[0].school)}, ${education[0].year}</p></div></section>
  <section class="commit"><div class="lane" aria-hidden="true">${lane('last')}</div><div><p>${education[1].degree}, ${esc(education[1].school)}, ${education[1].year}</p></div></section>`;

const pub = [
  line(`<i class="v">name</i>: <i class="s">abhishek_pande</i>`), line(`<i class="v">description</i>: <i class="s">${esc(person.role)}</i>`), line(''),
  line('<i class="c"># Point at a skill to see where I used it on this site.</i>'), line('<i class="v">dependencies</i>:'),
  ...skills.flatMap((g) => [line(`  <i class="v">${slug(g.group).replace(/-/g, '_')}</i>:`), ...g.items.map((s) => line(`    - <button type="button" class="skill" data-skill="${esc(s)}">${esc(s)}</button>`))]),
].join('');
const kv = (k, v, last) => line(`  <i class="v">"${k}"</i>: ${v}${last ? '' : ','}`);
const link = (href, t) => `<i class="s">"${ext(href, t)}"</i>`;
const contact = `<h1>Want to talk Flutter? Email me.</h1><p class="acts"><a class="btn" href="mailto:${person.email}">Email</a><button type="button" class="btn quiet" data-copy="${person.email}">Copy address</button></p><div class="code json">${[
  line('{'), kv('name', `<i class="s">"${person.name}"</i>`), kv('city', `<i class="s">"${person.city}"</i>`), kv('email', `<i class="s">"<a href="mailto:${person.email}">${person.email}</a>"</i>`),
  kv('linkedin', link(person.linkedin, person.linkedin.replace('https://www.', ''))), kv('github', link(person.github, person.github.replace('https://', ''))), kv('resume', '<i class="s">"<a href="#resume">abhishek-pande-resume.pdf</a>"</i>', true), line('}')].join('')}</div>`;
const resume = `<h1>Resume</h1><p class="lead">One PDF with my work, skills and education.</p><p class="acts">${ext(LIVE + person.resume, 'Open the PDF').replace('<a ', '<a class="btn" ')}<a class="btn quiet" href="#experience">Read it here instead</a></p>`;

const docs = [['readme', readme], [snuggle.id, snuggle.page], [stet.id, stet.page], [carselona.id, carselona.page], ['experience', log], ['skills', `<div class="split"><div class="code">${pub}</div><aside class="refs" aria-live="polite"></aside></div>`], ['contact', contact], ['resume', resume]];
const html = (await readFile(path.join(here, 'template.html'), 'utf8'))
  .replace('<!--docs-->', () => docs.map(([id, p]) => `<article class="doc" data-file="${id}" hidden><div class="page">${p}</div></article>`).join('\n'))
  .replace('/*data*/', () => JSON.stringify({ architecture, live: LIVE, email: person.email, jobs: experience.map((j) => ({ id: slug(j.company), role: j.role, company: j.company, dates: j.dates })) }).replace(/</g, '\\u003c'));
await writeFile(path.join(out, 'index.html'), html);

/* ---------- The site's demo scripts and their styles ---------- */
const comp = (n) => readFile(path.join(root, 'src/components', n), 'utf8');
const names = ['HeroWeb', 'CanvasDemo', 'SamePicture', 'SayOnce', 'StetVideo'];
const src = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await comp(n + '.astro')])));
const script = (n) => /<script>([\s\S]*?)<\/script>/.exec(src[n])[1];
await build({
  stdin: { contents: names.map((n) => `import 'demo:${n}';`).join('\n'), resolveDir: here }, bundle: true, format: 'esm', target: 'es2022', outfile: path.join(out, 'demos.js'),
  plugins: [{ name: 'astro-scripts', setup(b) { b.onResolve({ filter: /^demo:/ }, (a) => ({ path: a.path.slice(5), namespace: 'demo' })); b.onLoad({ filter: /.*/, namespace: 'demo' }, (a) => ({ contents: script(a.path), loader: 'ts', resolveDir: path.join(root, 'src/components') })); } }],
});
const css = (n) => /<style is:global>([\s\S]*?)<\/style>/.exec(src[n])[1];
await writeFile(path.join(out, 'style.css'), css('SamePicture') + css('SayOnce') + (await readFile(path.join(here, 'style.css'), 'utf8')));
await Promise.all([
  copyFile(path.join(here, 'app.js'), path.join(out, 'app.js')),
  copyFile(path.join(root, 'public/video/stet-demo.mp4'), path.join(out, 'stet-demo.mp4')),
  copyFile(path.join(root, 'public/video/stet-demo.en.vtt'), path.join(out, 'stet-demo.en.vtt')),
  copyFile(path.join(root, 'src/assets/projects/stet/demo-poster.jpg'), path.join(out, 'stet-poster.jpg')),
]);
console.log('Built', out);
