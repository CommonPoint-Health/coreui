// SPDX-License-Identifier: LGPL-3.0-or-later
// npm run test:tools
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  LOCALES,
  checkCatalogue,
  cataloguePath,
  extract,
  gnomeLocales,
  parseCatalogue,
  scanSource,
  serializeCatalogue,
} from './i18n.mjs';
import { parsePo, printfToPlaceholders, stripMnemonic } from './i18n-po.mjs';

test('the library catalogue matches the $localize strings in the source', async () => {
  assert.deepEqual(await checkCatalogue(), []);
});

test('scanSource reads IDs, meaning, description and placeholders', () => {
  const code = [
    'const a = $localize`:@@cpui.a:Plain`;',
    'const b = $localize`:Field label|Shown under the field@@cpui.b:Hello ${name}:NAME:, ${n} items ${m}`;',
    'const c = $localize`:Only a description@@cpui.c:Text with \\: colon`;',
  ].join('\n');
  const { messages, problems } = scanSource('x.ts', code);
  assert.deepEqual(problems, []);
  assert.deepEqual(
    messages.map(({ id, text, meaning, description, line }) => ({ id, text, meaning, description, line })),
    [
      { id: 'cpui.a', text: 'Plain', meaning: undefined, description: undefined, line: 1 },
      { id: 'cpui.b', text: 'Hello {$NAME}, {$PH_1} items {$PH_2}', meaning: 'Field label', description: 'Shown under the field', line: 2 },
      { id: 'cpui.c', text: 'Text with : colon', meaning: undefined, description: 'Only a description', line: 3 },
    ],
  );
});

test('scanSource rejects messages without a stable cpui.* ID and i18n attributes', () => {
  const code = [
    'const a = $localize`Untagged`;',
    'const b = $localize`:@@other.b:Wrong prefix`;',
    "@Component({ template: '<p i18n>Hi</p>' }) class X {}",
  ].join('\n');
  const { messages, problems } = scanSource('x.ts', code);
  assert.equal(messages.length, 0);
  assert.equal(problems.length, 3);
  assert.match(problems[0], /x\.ts:1: .*no @@ID/);
  assert.match(problems[1], /must start with "cpui\."/);
  assert.match(problems[2], /i18n template attribute/);
});

test('XLIFF placeholders and escaping round-trip, and Angular reads them', async () => {
  const cat = {
    srcLang: 'en-US',
    trgLang: 'de',
    units: [{ id: 'cpui.x', source: 'A < B & {$NAME}', target: '{$NAME}: A < B & C', state: 'translated', notes: [{ category: 'location', text: 'x.ts' }] }],
  };
  const xml = serializeCatalogue(cat);
  assert.deepEqual(parseCatalogue(xml), cat);
  const { Xliff2TranslationParser } = await import('@angular/localize/tools');
  const p = new Xliff2TranslationParser();
  const parsed = p.parse('x.xlf', xml, p.analyze('x.xlf', xml).hint);
  assert.deepEqual(parsed.diagnostics.messages.filter((d) => d.type === 'error'), []);
  assert.deepEqual(parsed.translations['cpui.x'].placeholderNames, ['NAME']);
});

/** A tiny library + catalogue in a temporary directory. */
function fixture(files) {
  const root = mkdtempSync(path.join(tmpdir(), 'cpui-i18n-'));
  const libraryDir = path.join(root, 'lib');
  const dir = path.join(root, 'i18n');
  mkdirSync(libraryDir);
  mkdirSync(dir);
  const seedsFile = path.join(root, 'seeds.json');
  writeFileSync(seedsFile, '{}');
  const gnomeSeedsFile = path.join(root, 'gnome-seeds.json');
  writeFileSync(gnomeSeedsFile, '{}');
  const opts = { libraryDir, dir, seedsFile, gnomeSeedsFile, referenceDir: path.join(root, 'no-upstream') };
  const write = (f) => {
    for (const [name, code] of Object.entries(f)) writeFileSync(path.join(libraryDir, name), code);
  };
  write(files);
  return { opts, write, root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test('check fails for a message missing from the catalogue and for an orphaned entry', async (t) => {
  const fx = fixture({ 'a.ts': 'const a = $localize`:@@cpui.a:Apple`;' });
  t.after(fx.cleanup);
  assert.deepEqual(extract(fx.opts).problems, []);
  assert.deepEqual(await checkCatalogue(fx.opts), []);

  fx.write({ 'a.ts': 'const b = $localize`:@@cpui.b:Banana`;' });
  const problems = await checkCatalogue(fx.opts);
  // Every file (source + each locale) reports both.
  assert.equal(problems.filter((p) => p.includes('"cpui.b" is missing')).length, LOCALES.length + 1);
  assert.equal(problems.filter((p) => p.includes('orphaned entry "cpui.a"')).length, LOCALES.length + 1);
});

test('check fails when the English text changed, a locale file is missing, or a target has no state', async (t) => {
  const fx = fixture({ 'a.ts': 'const a = $localize`:@@cpui.a:Apple`;' });
  t.after(fx.cleanup);
  extract(fx.opts);
  fx.write({ 'a.ts': 'const a = $localize`:@@cpui.a:Apples`;' });
  assert.ok((await checkCatalogue(fx.opts)).some((p) => p.includes('source is "Apple" but the code says "Apples"')));
  extract(fx.opts);

  rmSync(cataloguePath('sv', fx.opts.dir));
  const de = cataloguePath('de', fx.opts.dir);
  writeFileSync(de, readFileSync(de, 'utf8').replace('</source>', '</source>\n        <target>Äpfel</target>'));
  const problems = await checkCatalogue(fx.opts);
  assert.ok(problems.some((p) => p.endsWith('messages.sv.xlf: missing (run `npm run i18n`)')));
  assert.ok(problems.some((p) => p.includes('"cpui.a" has a target but state "initial"')));
});

test('extract keeps translations, resets changed messages and fills the source locales', async (t) => {
  const fx = fixture({ 'a.ts': 'const a = $localize`:@@cpui.a:Apple`; const b = $localize`:@@cpui.b:Pear`;' });
  t.after(fx.cleanup);
  extract(fx.opts);
  const de = cataloguePath('de', fx.opts.dir);
  const translated = readFileSync(de, 'utf8')
    .replace(/<segment state="initial">\n(\s*)<source>Apple<\/source>/, '<segment state="translated">\n$1<source>Apple</source>\n$1<target>Apfel</target>')
    .replace(/<segment state="initial">\n(\s*)<source>Pear<\/source>/, '<segment state="reviewed">\n$1<source>Pear</source>\n$1<target>Birne</target>');
  writeFileSync(de, translated);
  assert.deepEqual(await checkCatalogue(fx.opts), []);

  fx.write({ 'a.ts': 'const a = $localize`:@@cpui.a:Apple`; const b = $localize`:@@cpui.b:Pears`;' });
  extract(fx.opts);
  const units = parseCatalogue(readFileSync(de, 'utf8')).units;
  assert.deepEqual(units.map(({ id, state, target }) => ({ id, state, target })), [
    { id: 'cpui.a', state: 'translated', target: 'Apfel' },
    { id: 'cpui.b', state: 'initial', target: undefined },
  ]);
  const en = parseCatalogue(readFileSync(cataloguePath('en-US', fx.opts.dir), 'utf8')).units;
  assert.deepEqual(en.map(({ state, target }) => ({ state, target })), [
    { state: 'final', target: 'Apple' },
    { state: 'final', target: 'Pears' },
  ]);
  assert.deepEqual(await checkCatalogue(fx.opts), []);
});

test('Terra seeds are applied when the reference tree has them, and checked', async (t) => {
  const fx = fixture({ 'a.ts': 'const a = $localize`:@@cpui.a:Clear`;' });
  t.after(fx.cleanup);
  const ref = path.join(fx.root, 'upstream');
  const pkg = path.join(ref, 'terra-core-main/packages/terra-x/translations');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(path.join(pkg, 'de.json'), JSON.stringify({ 'Terra.x.clear': 'Entfernen' }));
  writeFileSync(path.join(pkg, 'fr.json'), JSON.stringify({ 'Terra.x.clear': 'Effacer {name}' }));
  writeFileSync(fx.opts.seedsFile, JSON.stringify({ 'cpui.a': { package: 'terra-core-main/packages/terra-x', key: 'Terra.x.clear' } }));
  const opts = { ...fx.opts, referenceDir: ref };
  extract(opts);
  const unit = (l) => parseCatalogue(readFileSync(cataloguePath(l, opts.dir), 'utf8')).units[0];
  assert.deepEqual([unit('de').state, unit('de').target], ['translated', 'Entfernen']);
  assert.equal(unit('fr').state, 'initial', 'Terra strings with placeholders are not seeded');
  assert.equal(unit('sv').state, 'initial');
  assert.deepEqual(await checkCatalogue(opts), []);

  const de = cataloguePath('de', opts.dir);
  writeFileSync(de, readFileSync(de, 'utf8').replace('Entfernen', 'Löschen'));
  assert.ok((await checkCatalogue(opts)).some((p) => p.includes('but Terra has "Entfernen"')));
});

test('parsePo reads contexts, multi-line strings, plurals and fuzzy flags, and skips obsolete entries', () => {
  const po = [
    'msgid ""',
    'msgstr "Content-Type: text/plain; charset=UTF-8\\n"',
    '',
    '#: gtk/gtkcolorchooserwidget.c:456',
    'msgctxt "Color name"',
    'msgid "Light Blue"',
    'msgstr "Helles Blau"',
    '',
    '#, fuzzy',
    'msgid "Old"',
    'msgstr "Alt"',
    '',
    'msgid "%d tab"',
    'msgid_plural "%d tabs"',
    'msgstr[0] "%d Reiter"',
    'msgstr[1] "%d Reiter"',
    '',
    'msgid "Long "',
    '"text"',
    'msgstr ""',
    '"Langer \\"Text\\""',
    '',
    '#~ msgid "Gone"',
    '#~ msgstr "Weg"',
  ].join('\n');
  const entries = parsePo(po);
  assert.deepEqual(entries.map((e) => e.msgid), ['', 'Light Blue', 'Old', '%d tab', 'Long text']);
  assert.equal(entries[1].msgctxt, 'Color name');
  assert.deepEqual(entries[1].refs, ['gtk/gtkcolorchooserwidget.c:456']);
  assert.equal(entries[2].fuzzy, true);
  assert.deepEqual(entries[3].msgstr, ['%d Reiter', '%d Reiter']);
  assert.equal(entries[4].msgstr[0], 'Langer "Text"');
});

test('printf conversions and mnemonics become our form', () => {
  assert.equal(stripMnemonic('_Show Text'), 'Show Text');
  assert.equal(stripMnemonic('Abb_rechen'), 'Abbrechen');
  assert.equal(stripMnemonic('a__b'), 'a_b');
  assert.equal(printfToPlaceholders('Red %d%%, Green %d%%', ['red', 'green']), 'Red {$red}%, Green {$green}%');
  assert.equal(printfToPlaceholders('%2$s: %1$s', ['n', 'color']), '{$color}: {$n}');
  assert.equal(printfToPlaceholders('Rot %d% %', ['red']), 'Rot {$red}%', '"% %" prints as "%"');
  assert.equal(printfToPlaceholders('%s and %s', ['one']), undefined, 'argument count must match');
  assert.equal(printfToPlaceholders('Plain', []), 'Plain');
});

test('GNOME seeds fill what Terra does not, map placeholders and are checked', async (t) => {
  const fx = fixture({
    'a.ts': [
      'const a = $localize`:@@cpui.a:Clear`;',
      'const b = $localize`:@@cpui.b:Avatar of ${name}:name:`;',
      'const c = $localize`:@@cpui.c:Show Text`;',
    ].join('\n'),
  });
  t.after(fx.cleanup);
  const ref = path.join(fx.root, 'upstream');
  const pkg = path.join(ref, 'terra-core-main/packages/terra-x/translations');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(path.join(pkg, 'de.json'), JSON.stringify({ 'Terra.x.clear': 'Entfernen' }));
  writeFileSync(fx.opts.seedsFile, JSON.stringify({ 'cpui.a': { package: 'terra-core-main/packages/terra-x', key: 'Terra.x.clear' } }));
  for (const project of ['libadwaita-main', 'gtk-main']) mkdirSync(path.join(ref, project, 'po'), { recursive: true });
  writeFileSync(
    path.join(ref, 'libadwaita-main/po/de.po'),
    ['msgid "Clear"', 'msgstr "Leeren"', '', 'msgid "Avatar of %s"', 'msgstr "Benutzerbild von %s"', ''].join('\n'),
  );
  writeFileSync(path.join(ref, 'gtk-main/po/de.po'), ['msgid "_Show Text"', 'msgstr "Text _anzeigen"', ''].join('\n'));
  writeFileSync(path.join(ref, 'gtk-main/po/pt_BR.po'), ['msgid "_Show Text"', 'msgstr "_Mostrar texto"', ''].join('\n'));
  writeFileSync(
    fx.opts.gnomeSeedsFile,
    JSON.stringify({
      'cpui.a': { project: 'libadwaita-main', msgid: 'Clear' },
      'cpui.b': { project: 'libadwaita-main', msgid: 'Avatar of %s' },
      'cpui.c': { project: 'gtk-main', msgid: '_Show Text' },
    }),
  );
  const opts = { ...fx.opts, referenceDir: ref };
  extract(opts);
  const unit = (l, id) => parseCatalogue(readFileSync(cataloguePath(l, opts.dir), 'utf8')).units.find((u) => u.id === id);
  assert.equal(unit('de', 'cpui.a').target, 'Entfernen', 'Terra wins');
  assert.equal(unit('de', 'cpui.b').target, 'Benutzerbild von {$name}');
  assert.equal(unit('de', 'cpui.c').target, 'Text anzeigen', 'mnemonic removed');
  assert.equal(unit('pt-BR', 'cpui.c').target, 'Mostrar texto');
  assert.equal(unit('pt', 'cpui.c').state, 'initial', 'pt does not borrow pt_BR');
  assert.deepEqual(await checkCatalogue(opts), []);

  const de = cataloguePath('de', opts.dir);
  writeFileSync(de, readFileSync(de, 'utf8').replace('Text anzeigen', 'Text zeigen'));
  assert.ok((await checkCatalogue(opts)).some((p) => p.includes('but GNOME has "Text anzeigen"')));

  writeFileSync(fx.opts.gnomeSeedsFile, JSON.stringify({ 'cpui.c': { project: 'gtk-main', msgid: 'Hide Text' } }));
  assert.ok((await checkCatalogue(opts)).some((p) => p.includes('which is not the English text "Show Text"')));
});

test('GNOME catalogue names for our locales', () => {
  assert.deepEqual(gnomeLocales('fi-FI'), ['fi_FI', 'fi']);
  assert.deepEqual(gnomeLocales('de'), ['de']);
  assert.deepEqual(gnomeLocales('en-GB'), ['en_GB']);
  assert.deepEqual(gnomeLocales('en-US'), []);
});
