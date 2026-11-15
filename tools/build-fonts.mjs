#!/usr/bin/env node
// SPDX-License-Identifier: LGPL-3.0-or-later
//
// build-fonts.mjs
//
// Converts the bundled fonts (CLAUDE.md §8a) to WOFF2 and writes the
// @font-face data for styles/_typography.scss.
//
// Usage:
//   node tools/build-fonts.mjs [<reference-dir>] [<library-dir>]
//   defaults: $AC_REFERENCE_DIR (tools/reference-dir.mjs)  projects/adwaita-clinical
//
// Outputs:   <library>/fonts/*.woff2
//            <library>/fonts/_fonts.generated.scss  ($font-faces)
//
// The fonts are OFL-licensed and OpenDyslexic has a Reserved Font Name. A
// WOFF2 copy may keep that name only if "the original font data remains
// unchanged except for WOFF compression" (OFL FAQ 2.2.1). WOFF2's optional
// glyf transform re-encodes outlines (the common encoder even drops the
// OVERLAP_SIMPLE flag), so this script writes WOFF2 with *null transforms*:
// every table is stored byte-for-byte and the whole set is Brotli-compressed
// (Node's zlib, font mode). Each output is then decoded again and every table
// compared with the source; any difference fails the build.
// The name records for copyright (ID 0), license (ID 13) and license URL
// (ID 14) must survive in every output. A source that lacks one is reported
// (see docs/decisions/0003-web-fonts.md) and the build continues.
// No WOFF2 metadata block is written, so nothing in it can contradict the font.
//
// Weight ranges come from the fonts themselves: the variable font's fvar
// `wght` axis, otherwise OS/2 usWeightClass. Style comes from OS/2 fsSelection.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { referenceDir } from './reference-dir.mjs';
import { brotliCompressSync, brotliDecompressSync, constants as zlib } from 'node:zlib';

const [, , refArg, libArg = 'projects/adwaita-clinical'] = process.argv;
const OUT = resolve(libArg, 'fonts');

// Family names are fixed by CLAUDE.md §8a and checked against each font.
const SOURCES = [
  ['Adwaita Sans', 'adwaita-fonts-main/sans/AdwaitaSans-Regular.ttf'],
  ['Adwaita Sans', 'adwaita-fonts-main/sans/AdwaitaSans-Italic.ttf'],
  ['Adwaita Mono', 'adwaita-fonts-main/mono/AdwaitaMono-Regular.ttf'],
  ['Adwaita Mono', 'adwaita-fonts-main/mono/AdwaitaMono-Italic.ttf'],
  ['Adwaita Mono', 'adwaita-fonts-main/mono/AdwaitaMono-Bold.ttf'],
  ['Adwaita Mono', 'adwaita-fonts-main/mono/AdwaitaMono-BoldItalic.ttf'],
  ['OpenDyslexic', 'opendyslexic-0/OpenDyslexic-Regular.otf'],
  ['OpenDyslexic', 'opendyslexic-0/OpenDyslexic-Italic.otf'],
  ['OpenDyslexic', 'opendyslexic-0/OpenDyslexic-Bold.otf'],
  ['OpenDyslexic', 'opendyslexic-0/OpenDyslexic-BoldItalic.otf'],
];

const REQUIRED_NAMES = { 0: 'copyright', 13: 'license description', 14: 'license URL' };

// ---------------------------------------------------------------- sfnt parsing

export function parseSfnt(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const numTables = dv.getUint16(4);
  const tables = new Map();
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const tag = String.fromCharCode(...buf.subarray(rec, rec + 4));
    const offset = dv.getUint32(rec + 8);
    const length = dv.getUint32(rec + 12);
    tables.set(tag, buf.subarray(offset, offset + length));
  }
  return tables;
}

const view = (t) => new DataView(t.buffer, t.byteOffset, t.byteLength);

function nameRecords(tables) {
  const t = tables.get('name');
  if (!t) return new Map();
  const dv = view(t);
  const count = dv.getUint16(2);
  const strOff = dv.getUint16(4);
  const out = new Map();
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const platform = dv.getUint16(r);
    const id = dv.getUint16(r + 6);
    const len = dv.getUint16(r + 8);
    const off = dv.getUint16(r + 10);
    const bytes = t.subarray(strOff + off, strOff + off + len);
    let text;
    if (platform === 3 || platform === 0) {
      text = '';
      for (let j = 0; j + 1 < bytes.length; j += 2) text += String.fromCharCode((bytes[j] << 8) | bytes[j + 1]);
    } else {
      text = String.fromCharCode(...bytes);
    }
    if (!out.has(id) || platform === 3) out.set(id, text);
  }
  return out;
}

// Static fonts: style and weight from the subfamily name (ID 17, else 2),
// cross-checked against OS/2 and head. CLAUDE.md §8a: static faces are 400 or 700.
function weightAndStyle(tables, names, rel, notes) {
  const os2 = view(tables.get('OS/2'));
  const fsSelection = os2.getUint16(62);
  const macStyle = view(tables.get('head')).getUint16(44);
  const subfamily = (names.get(17) ?? names.get(2) ?? '').toLowerCase();
  const italic = /italic|oblique/.test(subfamily) || (fsSelection & 1) === 1 || (macStyle & 2) === 2;
  const style = italic ? 'italic' : 'normal';
  if (italic !== ((fsSelection & 1) === 1)) {
    notes.push(`${basename(rel)}: subfamily "${subfamily}" but OS/2 fsSelection italic bit is ${fsSelection & 1}; using ${style}`);
  }
  const fvar = tables.get('fvar');
  if (fvar) {
    const dv = view(fvar);
    const axesOffset = dv.getUint16(4);
    const axisCount = dv.getUint16(8);
    const axisSize = dv.getUint16(10);
    for (let i = 0; i < axisCount; i++) {
      const a = axesOffset + i * axisSize;
      const tag = String.fromCharCode(...fvar.subarray(a, a + 4));
      if (tag === 'wght') {
        const fixed = (o) => dv.getInt32(o) / 65536;
        return { weight: `${fixed(a + 4)} ${fixed(a + 12)}`, style, variable: true };
      }
    }
  }
  const bold = /bold/.test(subfamily);
  const weight = bold ? 700 : 400;
  const usWeightClass = os2.getUint16(4);
  if (usWeightClass !== weight) {
    notes.push(`${basename(rel)}: OS/2 usWeightClass is ${usWeightClass}; using ${weight} ("${subfamily}")`);
  }
  return { weight: String(weight), style, variable: false };
}

// ---------------------------------------------------------------- WOFF2 (null transforms)
// https://www.w3.org/TR/WOFF2/ – header (5.1), table directory (5.2), known
// tags (Table 5.1), UIntBase128 (4.1). Transform version 0 is the null
// transform for every table except glyf/loca, where it is version 3.

const KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep',
  'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE',
  'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt',
  'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar',
  'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

function base128(n) {
  const bytes = [n & 0x7f];
  for (n = Math.floor(n / 128); n > 0; n = Math.floor(n / 128)) bytes.unshift((n & 0x7f) | 0x80);
  return bytes;
}

export function encodeWoff2(sfnt) {
  const dv = new DataView(sfnt.buffer, sfnt.byteOffset, sfnt.byteLength);
  const tables = [...parseSfnt(sfnt)].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  // loca must directly follow glyf in the directory.
  const glyf = tables.findIndex(([t]) => t === 'glyf');
  const loca = tables.findIndex(([t]) => t === 'loca');
  if (glyf >= 0 && loca >= 0 && loca !== glyf + 1) {
    const [l] = tables.splice(loca, 1);
    tables.splice(tables.findIndex(([t]) => t === 'glyf') + 1, 0, l);
  }

  const dir = [];
  for (const [tag, data] of tables) {
    const known = KNOWN_TAGS.indexOf(tag);
    const transform = tag === 'glyf' || tag === 'loca' ? 3 : 0;
    dir.push((transform << 6) | (known >= 0 ? known : 63));
    if (known < 0) dir.push(...[...tag].map((c) => c.charCodeAt(0)));
    dir.push(...base128(data.length));
  }
  const stream = Buffer.concat(tables.map(([, d]) => d));
  const compressed = brotliCompressSync(stream, {
    params: {
      [zlib.BROTLI_PARAM_MODE]: zlib.BROTLI_MODE_FONT,
      [zlib.BROTLI_PARAM_QUALITY]: 11,
      [zlib.BROTLI_PARAM_SIZE_HINT]: stream.length,
    },
  });

  const totalSfntSize =
    12 + 16 * tables.length + tables.reduce((n, [, d]) => n + Math.ceil(d.length / 4) * 4, 0);
  const headerSize = 48;
  const unpadded = headerSize + dir.length + compressed.length;
  const length = Math.ceil(unpadded / 4) * 4;
  const out = new Uint8Array(length);
  const o = new DataView(out.buffer);
  out.set([0x77, 0x4f, 0x46, 0x32], 0); // 'wOF2'
  o.setUint32(4, dv.getUint32(0)); // flavor: the sfnt version
  o.setUint32(8, length);
  o.setUint16(12, tables.length);
  o.setUint16(14, 0);
  o.setUint32(16, totalSfntSize);
  o.setUint32(20, compressed.length);
  o.setUint16(24, 1); // font version: kept at 1.0, the font's own version is in head/name
  o.setUint16(26, 0);
  // metaOffset, metaLength, metaOrigLength, privOffset, privLength stay 0.
  out.set(dir, headerSize);
  out.set(compressed, headerSize + dir.length);
  return out;
}

/** Decodes a null-transform WOFF2 back to its tables (for verification). */
export function decodeWoff2Tables(woff2) {
  const dv = new DataView(woff2.buffer, woff2.byteOffset, woff2.byteLength);
  if (dv.getUint32(0) !== 0x774f4632) throw new Error('not a WOFF2 file');
  const numTables = dv.getUint16(12);
  const compressedLength = dv.getUint32(20);
  let p = 48;
  const entries = [];
  for (let i = 0; i < numTables; i++) {
    const flags = woff2[p++];
    let tag = KNOWN_TAGS[flags & 63];
    if ((flags & 63) === 63) {
      tag = String.fromCharCode(...woff2.subarray(p, p + 4));
      p += 4;
    }
    const transform = flags >> 6;
    let length = 0;
    let b;
    do {
      b = woff2[p++];
      length = length * 128 + (b & 0x7f);
    } while (b & 0x80);
    const nullTransform = tag === 'glyf' || tag === 'loca' ? transform === 3 : transform === 0;
    if (!nullTransform) throw new Error(`table ${tag} uses transform ${transform}`);
    entries.push([tag, length]);
  }
  const stream = brotliDecompressSync(woff2.subarray(p, p + compressedLength));
  const tables = new Map();
  let off = 0;
  for (const [tag, length] of entries) {
    tables.set(tag, new Uint8Array(stream.subarray(off, off + length)));
    off += length;
  }
  if (off !== stream.length) throw new Error('compressed stream length does not match the directory');
  return tables;
}

const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Differences between the source tables and the decoded WOFF2 tables (must be none). */
export function compareTables(src, decoded) {
  const problems = [];
  for (const tag of new Set([...src.keys(), ...decoded.keys()])) {
    const a = src.get(tag);
    const b = decoded.get(tag);
    if (!a || !b) problems.push(`table ${tag} ${a ? 'dropped' : 'added'}`);
    else if (!same(a, b)) problems.push(`table ${tag} changed`);
  }
  return problems;
}

// ---------------------------------------------------------------- build

function main() {
  const REF = refArg ? resolve(refArg) : referenceDir('build-fonts');
  mkdirSync(OUT, { recursive: true });
  // Remove only this script's outputs (the icon font lives here too).
  const ours = new Set(SOURCES.map(([, rel]) => basename(rel).replace(/\.(ttf|otf)$/, '.woff2')));
  for (const f of readdirSync(OUT)) if (ours.has(f)) rmSync(join(OUT, f));

  const faces = [];
  const missingNames = [];
  const notes = [];
  let failed = false;

  for (const [family, rel] of SOURCES) {
    const src = new Uint8Array(readFileSync(join(REF, rel)));
    const tables = parseSfnt(src);
    const names = nameRecords(tables);
    const fontFamily = names.get(16) ?? names.get(1) ?? '';
    if (!fontFamily.startsWith(family)) {
      throw new Error(`${rel}: family "${fontFamily}" does not match "${family}"`);
    }

    const woff2 = encodeWoff2(src);
    const decoded = decodeWoff2Tables(woff2);

    const problems = compareTables(tables, decoded);
    if (problems.length) {
      failed = true;
      console.error(`✗ ${rel}: WOFF2 changed the font data:\n    ${problems.join('\n    ')}`);
    }

    const outNames = nameRecords(decoded);
    for (const [id, what] of Object.entries(REQUIRED_NAMES)) {
      const inSrc = names.has(Number(id));
      const inOut = outNames.has(Number(id));
      if (inSrc && !inOut) {
        failed = true;
        console.error(`✗ ${rel}: name ID ${id} (${what}) was dropped by the conversion`);
      } else if (!inSrc) {
        missingNames.push(`${basename(rel)}: no name ID ${id} (${what}) in the source font`);
      }
    }

    const file = basename(rel).replace(/\.(ttf|otf)$/, '.woff2');
    writeFileSync(join(OUT, file), woff2);
    const { weight, style, variable } = weightAndStyle(tables, names, rel, notes);
    faces.push({ family, file, weight, style });
    console.log(
      `${problems.length ? '✗' : '✓'} ${file.padEnd(32)} ${family}, ${style}, weight ${weight}${variable ? ' (variable)' : ''}, ` +
        `${(src.length / 1024).toFixed(0)} KiB → ${(woff2.length / 1024).toFixed(0)} KiB`,
    );
  }

  for (const m of [...notes, ...missingNames]) console.warn(`! ${m}`);
  if (failed) {
    console.error('build-fonts: failed; nothing written to _fonts.generated.scss');
    process.exit(1);
  }

  const scss = `// SPDX-License-Identifier: LGPL-3.0-or-later
// GENERATED by tools/build-fonts.mjs. Do not edit.
// Values read from the font files (fvar wght axis, OS/2 usWeightClass, fsSelection).
// Fonts: Adwaita Sans / Mono and OpenDyslexic, SIL Open Font License 1.1 (see NOTICE).
$font-faces: (
${faces
  .map((f) => `  (family: '${f.family}', file: '${f.file}', weight: ${f.weight}, style: ${f.style}),`)
  .join('\n')}
) !default;
`;
  writeFileSync(join(OUT, '_fonts.generated.scss'), scss);
  console.log(`wrote ${faces.length} fonts and _fonts.generated.scss to ${OUT}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main();
}
