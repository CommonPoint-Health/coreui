// SPDX-License-Identifier: LGPL-3.0-or-later
// Checks the Sass breakpoint() mixin (_breakpoints.scss) against the TypeScript
// condition parser (src/lib/breakpoint-condition.ts): same queries, same names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compileString } from 'sass';

const here = fileURLToPath(new URL('.', import.meta.url));

function compile(body) {
  return compileString(`@use 'breakpoints' as b;\n${body}`, { loadPaths: [here] }).css;
}

/** The query `breakpoint-query()` returns, read back from a custom property. */
function query(condition, inside = 'media') {
  const css = compile(`.x { --q: #{b.breakpoint-query(${JSON.stringify(condition)}, ${inside})}; }`);
  return css.match(/--q:\s*([^;]+);/)[1].trim();
}

// The TypeScript expectations, as in breakpoint-condition.ts's header and its spec.
const CASES = [
  ['min-width: 500px', '(min-width: 500px)'],
  ['max-width: 400sp', '(max-width: 25em)'],
  ['max-width:550sp', '(max-width: 34.375em)'],
  ['min-height: 300pt', '(min-height: 300pt)'],
  ['max-aspect-ratio: 4/3', '(max-aspect-ratio: 4/3)'],
  ['min-aspect-ratio: 16 / 9', '(min-aspect-ratio: 16/9)'],
  ['min-width: 400px and max-width: 600px or max-height: 300px', '(((min-width: 400px) and (max-width: 600px)) or (max-height: 300px))'],
  ['min-width: 400px and (max-width: 600px or max-height: 300px)', '((min-width: 400px) and ((max-width: 600px) or (max-height: 300px)))'],
  ['min-width: 0.5px', '(min-width: 0.5px)'],
  ['max-height: 500', '(max-height: 500px)'],
  ['max-aspect-ratio: 1', '(max-aspect-ratio: 1/1)'],
  ['max-width: 360sp or max-width: 360px', '((max-width: 22.5em) or (max-width: 360px))'],
];

test('breakpoint-query() turns conditions into media queries as the TypeScript parser does', () => {
  for (const [condition, expected] of CASES) assert.equal(query(condition), expected, condition);
});

test('container queries use rem for sp, and names resolve', () => {
  assert.equal(query('max-width: 400sp', 'container'), '(max-width: 25rem)');
  assert.equal(query('small'), '(max-width: 25em)');
  assert.equal(query('medium', 'container'), '(max-width: 34.375rem)');
});

test('the mixin emits @media for the viewport and a named @container for bins', () => {
  const css = compile(`.a { @include b.breakpoint(small) { color: red; } }\n.b { @include b.breakpoint('max-width: 550sp', $in: bin) { color: red; } }`);
  assert.match(css, /@media \(max-width: 25em\)/);
  assert.match(css, /@container cpui-breakpoint-bin \(max-width: 34\.375rem\)/);
});

test('bad conditions and heights in bins fail the build', () => {
  assert.throws(() => query('max-width: 4x0px'));
  assert.throws(() => query('wide-ness: 3px'));
  assert.throws(() => query('(max-width: 3px'));
  assert.throws(() => query('max-height: 300px', 'container'));
  assert.throws(() => query('min-aspect-ratio: 4/3', 'container'));
});

test('the named breakpoints match CPUI_BREAKPOINTS in breakpoint-condition.ts', () => {
  const ts = readFileSync(new URL('../src/lib/breakpoint-condition.ts', import.meta.url), 'utf8');
  const block = ts.match(/export const CPUI_BREAKPOINTS = \{([\s\S]*?)\}/)[1];
  const tsNames = [...block.matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]);
  const scss = readFileSync(new URL('_breakpoints.scss', import.meta.url), 'utf8');
  const map = scss.match(/\$breakpoints: \(([\s\S]*?)\);/)[1];
  const scssNames = [...map.matchAll(/'(\w+)':\s*'([^']+)'/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(scssNames, tsNames);
});
