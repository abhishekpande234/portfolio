// The Problems panel and the live demo list point at words and files that must exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transformWithEsbuild } from 'vite';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const { code } = await transformWithEsbuild(read('../src/data/editor.ts'), 'editor.ts');
const { problems, demos, skillWords } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

for (const p of problems) test(`problem: ${p.text}`, () => assert.ok(read(`../src/content/projects/${p.file}.mdx`).includes(p.find)));
test('demos point at pages that exist', () => demos.forEach((d) => assert.ok(read(`../src/content/projects/${d.file}.mdx`))));
test('skill words belong to skills in site.ts', () => Object.keys(skillWords).forEach((s) => assert.ok(read('../src/site.ts').includes(`'${s}'`), s)));
