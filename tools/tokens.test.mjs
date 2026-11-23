// SPDX-License-Identifier: LGPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const colors = readFileSync(
  new URL('../projects/adwaita-clinical/styles/tokens/_colors.generated.scss', import.meta.url),
  'utf8',
);

test('generated colour tokens use light-dark for scheme pairs', () => {
  assert.match(colors, /@mixin scheme-tokens/);
  assert.match(colors, /--window-bg-color:\s*light-dark\(/);
  assert.doesNotMatch(colors, /--standalone-color-oklab:\s*light-dark\(/);
  assert.match(colors, /@mixin color-tokens[\s\S]*:root\[data-ac-color-scheme='dark'\][\s\S]*color-scheme:\s*dark/);
});
