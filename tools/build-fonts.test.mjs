// SPDX-License-Identifier: LGPL-3.0-or-later
// node --test tools/   (npm run test:tools)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { compareTables, decodeWoff2Tables, encodeWoff2, parseSfnt } from './build-fonts.mjs';

const SRC = 'reference/opendyslexic-0/OpenDyslexic-Regular.otf';
const TTF = 'reference/adwaita-fonts-main/mono/AdwaitaMono-Regular.ttf';

for (const file of [SRC, TTF]) {
  test(`WOFF2 round trip keeps every table of ${file} byte-identical`, { skip: !existsSync(file) }, () => {
    const src = new Uint8Array(readFileSync(file));
    const woff2 = encodeWoff2(src);
    assert.equal(String.fromCharCode(...woff2.subarray(0, 4)), 'wOF2');
    assert.ok(woff2.length < src.length);
    assert.deepEqual(compareTables(parseSfnt(src), decodeWoff2Tables(woff2)), []);
  });
}

test('compareTables reports a changed, dropped or added table', { skip: !existsSync(SRC) }, () => {
  const tables = parseSfnt(new Uint8Array(readFileSync(SRC)));
  const changed = new Map(tables);
  const name = new Uint8Array(changed.get('name'));
  name[name.length - 1] ^= 1;
  changed.set('name', name);
  changed.delete('post');
  changed.set('ZZZZ', new Uint8Array(4));
  assert.deepEqual(compareTables(tables, changed).sort(), ['table ZZZZ added', 'table name changed', 'table post dropped']);
});
