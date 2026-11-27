// SPDX-License-Identifier: LGPL-3.0-or-later
// The about dialog's library credits (ADW_LIBRARY_CREDITS, decision 0067) must say what NOTICE says:
// one `works` entry per NOTICE section, with the same name and licence, and the library's own licence.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const notice = readFileSync(new URL('../NOTICE', import.meta.url), 'utf8');
const credits = readFileSync(
  new URL('../projects/adwaita-clinical/dialog/library-credits.ts', import.meta.url),
  'utf8',
);

/** NOTICE's "License:" wording → SPDX identifier. */
const SPDX = [
  [/^(LGPL-2\.1-or-later)\b/, 'LGPL-2.1-or-later'],
  [/Attribution-ShareAlike 3\.0/, 'CC-BY-SA-3.0'],
  [/SIL Open Font License, Version 1\.1/, 'OFL-1.1'],
  [/Apache License, Version 2\.0/, 'Apache-2.0'],
];

function spdx(license) {
  for (const [pattern, id] of SPDX) if (pattern.test(license)) return id;
  throw new Error(`No SPDX identifier known for NOTICE's licence "${license}": add it to tools/notice.test.mjs.`);
}

/** NOTICE's third-party sections: the title line (parenthesised notes dropped) and the licence. */
function noticeSections() {
  const parts = notice.split(/^-{20,}$/m).slice(1);
  return parts.map((part) => {
    const lines = part.trim().split('\n');
    const name = lines[0].replace(/\s*\(.*\)\s*$/, '').trim();
    const license = lines.find((l) => l.startsWith('License:'))?.slice('License:'.length).trim();
    assert.ok(license, `NOTICE section "${name}" has no "License:" line`);
    return { name, license: spdx(license) };
  });
}

/** The `works` entries of library-credits.ts. */
function creditedWorks() {
  const block = /works:\s*\[([\s\S]*?)\n\s*\],/.exec(credits)?.[1] ?? '';
  return [...block.matchAll(/name:\s*'([^']+)',\s*license:\s*'([^']+)'/g)].map(([, name, license]) => ({ name, license }));
}

test('every NOTICE section is credited with the same licence, and nothing else is', () => {
  const sections = noticeSections();
  assert.ok(sections.length >= 6, 'NOTICE sections were not found');
  assert.deepEqual(creditedWorks(), sections);
});

test("the library's own licence matches NOTICE", () => {
  assert.match(notice, /GNU Lesser General Public License, version 3 or \(at your\s+option\) any later version/);
  assert.match(credits, /license:\s*'LGPL-3\.0-or-later'/);
  assert.match(credits, /name:\s*'Adwaita Clinical'/);
});
