// Runs the browser port of Stet's rules against a copy of the app's own fixture (docs/fixtures/intents.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transformWithEsbuild } from 'vite';

const load = async (path) => {
  const { code } = await transformWithEsbuild(readFileSync(new URL(path, import.meta.url), 'utf8'), 'mod.ts');
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
};
const { split, suggest, clauses, lifetime, defaultRoutine } = await load('../src/lib/stet-rules.ts');
const { resolveVisibleStrokes } = await load('../src/lib/canvas-order.ts');
const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const fixture = json('./stet-intents.json');
const now = { minute: 600, weekday: 2 }; // Wednesday 14 Jan 2026, 10:00
for (const c of fixture.cases) {
  test(`stet: ${c.say}`, () => {
    const got = split(c.say, now);
    assert.equal(got.length, c.items.length);
    c.items.forEach((w, i) => {
      const g = got[i];
      assert.equal(g.kind, w.kind);
      if (w.title) assert.equal(g.title, w.title);
      if (w.date) assert.equal(`2026-01-${14 + g.hint.day}`, w.date);
      if (w.time) assert.equal(clock(g.hint.time), w.time);
      if (w.part) assert.equal(g.hint.part, w.part);
      if (w.relativeMinutes) assert.equal(g.hint.relative, w.relativeMinutes);
      if (w.sleep) assert.equal(clock(g.command.sleep), w.sleep);
      if (w.wake) assert.equal(clock(g.command.wake), w.wake);
      if (w.command) assert.equal(g.command.type, w.command);
    });
  });
}

const at = (say, busy = [], n = { minute: 480, weekday: 2 }) => suggest(split(say, n)[0], defaultRoutine, busy, n);
test('stet: an untimed task lands on its usual time', () => {
  assert.equal(clock(at('call mom').at), '19:30');
  assert.equal(clock(at('pay the electricity bill').at), '10:00');
  assert.equal(clock(at('buy milk').at), '18:30');
});
test('stet: a busy slot pushes it to the nearest free half hour', () => {
  assert.equal(clock(at('call mom', [{ start: 1140, end: 1200, title: 'Dinner' }]).at), '20:00');
});
test('stet: a time inside sleep is moved, and says so', () => {
  const s = at('remind me to stretch at 2 am');
  assert.equal(clock(s.at), '22:00');
  assert.equal(s.moved, true);
});
test('stet: "salt and pepper" is one thing', () => assert.equal(clauses('salt and pepper are in the top drawer').length, 1));
test('stet: lifetimes', () => {
  assert.equal(lifetime('Parked at B2, slot 14'), 'temporary');
  assert.equal(lifetime('Lent my drill to Rahul'), 'lent out');
  assert.equal(lifetime('my passport is in the blue bag'), 'until it changes');
});

test('snuggle sync: matches the shared Dart/TypeScript fixture', () => {
  const f = json('./canvas-render-fixture.json');
  assert.deepEqual(resolveVisibleStrokes(f).map((s) => s.strokeId), f.expectedVisibleStrokeIdsInOrder);
});
