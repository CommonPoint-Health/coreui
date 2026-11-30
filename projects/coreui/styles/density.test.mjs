// SPDX-License-Identifier: LGPL-3.0-or-later
// Checks the density properties (_density.scss, decision 0069): each size scales with the level,
// the OpenDyslexic factor and the coarse-pointer factor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { compileString } from 'sass';

const here = fileURLToPath(new URL('.', import.meta.url));
const { css } = compileString(`@use 'density';\n@include density.density-tokens;`, { loadPaths: [here] });

test('sizes interpolate with the level, the font factor and the pointer factor', () => {
  const row = css.match(/--cpui-row-min-height:\s*([^;]+);/)[1];
  assert.match(row, /var\(--cpui-density-level, 0\)/);
  assert.match(row, /var\(--cpui-density-font-factor, 1\)/);
  assert.match(row, /var\(--cpui-density-pointer-factor, 1\)/);
});

test('a coarse primary pointer halves the level', () => {
  assert.match(css, /@media \(pointer: coarse\)\s*\{\s*:root\s*\{\s*--cpui-density-pointer-factor:\s*0\.5;/);
});

test('sizes that do not change with density stay fixed', () => {
  // Every property is either a fixed length or a rounded interpolation.
  for (const [, name, value] of css.matchAll(/--cpui-([\w-]+):\s*([^;]+);/g)) {
    if (name.startsWith('density-')) continue;
    assert.ok(/^\d+px$/.test(value) || value.startsWith('round('), `${name}: ${value}`);
  }
});
