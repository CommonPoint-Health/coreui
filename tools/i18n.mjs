#!/usr/bin/env node
// SPDX-License-Identifier: LGPL-3.0-or-later
//
// i18n.mjs
//
// Keeps the library's translation catalogue (CLAUDE.md §9, decision 0009).
//
// Usage:
//   node tools/i18n.mjs extract   (npm run i18n)        update the catalogue from the source
//   node tools/i18n.mjs check     (npm run i18n:check)  fail if the catalogue is out of date
//
// Source:    every `$localize` tagged template in projects/adwaita-clinical
//            (specs, stories and harnesses excluded). Each needs a stable
//            `@@adw.*` ID. `i18n` attributes in templates are not allowed: a
//            library cannot run `ng extract-i18n`, so only `$localize` is read.
// Catalogue: projects/adwaita-clinical/i18n/
//              messages.xlf            source messages (en-US), no targets
//              messages.<locale>.xlf   one per Terra locale, XLIFF 2.0
// States:    `initial`     needs translation; no <target>, so the English source
//                          is shown until someone translates it
//            `translated`  seeded from Terra (see tools/i18n-terra-seeds.json)
//                          or translated by a person
//            `reviewed`, `final` set by translators; `final` also marks the
//                          source locales (en, en-US), whose target is the source
// Nothing is machine-translated. `extract` adds new messages as `initial`
// (or seeds them from Terra when the reference tree is present and the seed
// map names a Terra key), resets a message whose English text changed, drops
// messages no longer in the source and keeps every other translation as it is.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { XMLParser } from 'fast-xml-parser';
import { optionalReferenceDir } from './reference-dir.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const LIBRARY_DIR = path.join(ROOT, 'projects/adwaita-clinical');
export const CATALOGUE_DIR = path.join(LIBRARY_DIR, 'i18n');
export const SEEDS_FILE = path.join(ROOT, 'tools/i18n-terra-seeds.json');
/** Upstream sources (Terra's translations), from AC_REFERENCE_DIR; seeds are skipped without it. */
export const REFERENCE_DIR = optionalReferenceDir();

/** Terra's locales (CLAUDE.md §9). */
export const LOCALES = [
  'ar', 'de', 'en', 'en-AU', 'en-CA', 'en-GB', 'en-US', 'es', 'es-ES', 'es-US', 'fi-FI',
  'fr', 'fr-FR', 'nl', 'nl-BE', 'pt', 'pt-BR', 'sv', 'sv-SE',
];
export const SOURCE_LANG = 'en-US';
/** Locales whose text is the source text itself. */
export const SOURCE_LOCALES = ['en', 'en-US'];
const STATES = ['initial', 'translated', 'reviewed', 'final'];
const ID_PREFIX = 'adw.';

// ---------------------------------------------------------------------------
// Messages in the source
// ---------------------------------------------------------------------------

/**
 * @typedef {{ id: string, text: string, meaning?: string, description?: string,
 *             file: string, line: number }} SourceMessage
 * `text` writes placeholders as `{$NAME}`, as Angular's JSON format and
 * `loadTranslations()` do.
 */

function isSourceFile(file) {
  return (
    /\.ts$/.test(file) &&
    !/\.(spec|stories)\.ts$/.test(file) &&
    !/\.d\.ts$/.test(file) &&
    !file.split(path.sep).includes('testing') &&
    path.basename(file) !== 'test-setup.ts'
  );
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** Index of the `:` that ends a metadata block starting at 0, honouring `\:` in the raw text. */
function metadataEnd(raw) {
  for (let i = 1; i < raw.length; i++) {
    if (raw[i] === '\\') i++;
    else if (raw[i] === ':') return i;
  }
  return -1;
}

/** Cooks a raw template fragment (escapes as in a template literal). */
function cook(raw) {
  return ts.createSourceFile('x.ts', '`' + raw + '`', ts.ScriptTarget.Latest)
    .statements[0].expression.text;
}

/**
 * Finds the `$localize` messages in one TypeScript source.
 * @returns {{ messages: SourceMessage[], problems: string[] }}
 */
export function scanSource(fileName, code) {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true);
  /** @type {SourceMessage[]} */
  const messages = [];
  const problems = [];
  const visit = (node) => {
    if (ts.isTaggedTemplateExpression(node) && node.tag.getText(sf) === '$localize') {
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      const where = `${fileName}:${line}`;
      const tpl = node.template;
      const heads = ts.isNoSubstitutionTemplateLiteral(tpl)
        ? [tpl.rawText ?? '']
        : [tpl.head.rawText ?? '', ...tpl.templateSpans.map((s) => s.literal.rawText ?? '')];
      let head = heads[0];
      let meta = '';
      if (head.startsWith(':')) {
        const end = metadataEnd(head);
        if (end > 0) {
          meta = head.slice(1, end);
          head = head.slice(end + 1);
        }
      }
      let text = cook(head);
      for (let i = 1; i < heads.length; i++) {
        let part = heads[i];
        let name = i === 1 ? 'PH' : `PH_${i - 1}`;
        if (part.startsWith(':')) {
          const end = metadataEnd(part);
          if (end > 0) {
            name = part.slice(1, end);
            part = part.slice(end + 1);
          }
        }
        text += `{$${name}}` + cook(part);
      }
      const [meaningDesc, idPart] = meta.split('@@');
      const id = idPart?.split('␟')[0];
      if (!id) {
        problems.push(`${where}: $localize message "${text}" has no @@ID; give it a stable "@@${ID_PREFIX}…" ID`);
      } else if (!id.startsWith(ID_PREFIX)) {
        problems.push(`${where}: message ID "${id}" must start with "${ID_PREFIX}"`);
      } else {
        const [m, d] = (meaningDesc ?? '').includes('|') ? meaningDesc.split('|') : [undefined, meaningDesc];
        const msg = { id, text, file: fileName, line };
        if (m) msg.meaning = m;
        if (d) msg.description = d;
        messages.push(msg);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  // Angular i18n attributes in inline templates (or .html files, checked by the caller).
  if (/\si18n(-[\w.-]+)?(?=[\s=>/])/.test(code)) {
    problems.push(`${fileName}: uses an i18n template attribute; library strings must use $localize (decision 0009)`);
  }
  return { messages, problems };
}

/** Collects every message in the library. Duplicate IDs must carry the same text. */
export function collectSourceMessages(libraryDir = LIBRARY_DIR) {
  /** @type {Map<string, SourceMessage & { files: string[] }>} */
  const byId = new Map();
  const problems = [];
  for (const full of walk(libraryDir).sort()) {
    const rel = path.relative(libraryDir, full).split(path.sep).join('/');
    if (full.startsWith(CATALOGUE_DIR + path.sep)) continue;
    if (/\.html$/.test(full)) {
      if (/\si18n(-[\w.-]+)?(?=[\s=>/])/.test(readFileSync(full, 'utf8'))) {
        problems.push(`${rel}: uses an i18n template attribute; library strings must use $localize (decision 0009)`);
      }
      continue;
    }
    if (!isSourceFile(full)) continue;
    const code = readFileSync(full, 'utf8');
    if (!code.includes('$localize') && !code.includes('i18n')) continue;
    const scan = scanSource(rel, code);
    problems.push(...scan.problems);
    for (const msg of scan.messages) {
      const prev = byId.get(msg.id);
      if (!prev) {
        byId.set(msg.id, { ...msg, files: [rel] });
      } else if (prev.text !== msg.text || prev.meaning !== msg.meaning) {
        problems.push(`${rel}:${msg.line}: ID "${msg.id}" is already used for "${prev.text}" (${prev.file}:${prev.line})`);
      } else if (!prev.files.includes(rel)) {
        prev.files.push(rel);
      }
    }
  }
  return { messages: [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), problems };
}

// ---------------------------------------------------------------------------
// XLIFF 2.0 reading and writing
// ---------------------------------------------------------------------------

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => escapeXml(s).replace(/"/g, '&quot;');

/** Message text (`{$NAME}` placeholders) → XLIFF 2.0 inline content. */
export function toXliffContent(text) {
  let n = 0;
  return text
    .split(/(\{\$[^}]+\})/)
    .map((part) => {
      const ph = /^\{\$([^}]+)\}$/.exec(part);
      return ph ? `<ph id="${n++}" equiv="${escapeAttr(ph[1])}"/>` : escapeXml(part);
    })
    .join('');
}

/** XLIFF inline content (fast-xml-parser preserveOrder nodes) → message text. */
function fromXliffNodes(nodes) {
  let out = '';
  for (const node of nodes ?? []) {
    if ('#text' in node) out += String(node['#text']);
    else if ('ph' in node) out += `{$${node[':@']?.['@_equiv'] ?? node[':@']?.['@_id']}}`;
    else {
      const tag = Object.keys(node).find((k) => k !== ':@');
      throw new Error(`unsupported inline element <${tag}>`);
    }
  }
  return out;
}

/**
 * @typedef {{ id: string, source: string, target?: string, state: string,
 *             notes: { category: string, text: string }[] }} Unit
 * @typedef {{ srcLang: string, trgLang?: string, units: Unit[] }} Catalogue
 */

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  trimValues: false,
  parseTagValue: false,
  processEntities: true,
});

const child = (nodes, tag) => nodes?.find((n) => tag in n);
const children = (nodes, tag) => (nodes ?? []).filter((n) => tag in n);

/** @returns {Catalogue} */
export function parseCatalogue(xml) {
  const doc = parser.parse(xml);
  const xliff = child(doc, 'xliff');
  if (!xliff) throw new Error('no <xliff> element');
  const attrs = xliff[':@'] ?? {};
  if (attrs['@_version'] !== '2.0') throw new Error('not XLIFF 2.0');
  const file = child(xliff.xliff, 'file');
  if (!file) throw new Error('no <file> element');
  const units = children(file.file, 'unit').map((u) => {
    const id = u[':@']?.['@_id'];
    const segment = child(u.unit, 'segment');
    if (!segment) throw new Error(`unit ${id}: no <segment>`);
    const state = segment[':@']?.['@_state'] ?? 'initial';
    const source = child(segment.segment, 'source');
    const target = child(segment.segment, 'target');
    const notes = children(child(u.unit, 'notes')?.notes, 'note').map((n) => ({
      category: n[':@']?.['@_category'] ?? '',
      text: fromXliffNodes(n.note),
    }));
    /** @type {Unit} */
    const unit = { id, source: fromXliffNodes(source?.source), state, notes };
    if (target) unit.target = fromXliffNodes(target.target);
    return unit;
  });
  return { srcLang: attrs['@_srcLang'], trgLang: attrs['@_trgLang'], units };
}

/** @param {Catalogue} cat */
export function serializeCatalogue(cat) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- SPDX-License-Identifier: LGPL-3.0-or-later -->',
    '<!-- Adwaita Clinical translation catalogue (decision 0009). Update with `npm run i18n`. -->',
    `<xliff version="2.0" xmlns="urn:oasis:names:tc:xliff:document:2.0" srcLang="${cat.srcLang}"` +
      (cat.trgLang ? ` trgLang="${cat.trgLang}"` : '') +
      '>',
    '  <file id="ngi18n" original="ng.template">',
  ];
  for (const u of cat.units) {
    lines.push(`    <unit id="${escapeAttr(u.id)}">`);
    if (u.notes.length) {
      lines.push('      <notes>');
      for (const n of u.notes) {
        lines.push(`        <note category="${escapeAttr(n.category)}">${escapeXml(n.text)}</note>`);
      }
      lines.push('      </notes>');
    }
    lines.push(cat.trgLang ? `      <segment state="${u.state}">` : '      <segment>');
    lines.push(`        <source>${toXliffContent(u.source)}</source>`);
    if (u.target !== undefined) lines.push(`        <target>${toXliffContent(u.target)}</target>`);
    lines.push('      </segment>', '    </unit>');
  }
  lines.push('  </file>', '</xliff>', '');
  return lines.join('\n');
}

export const cataloguePath = (locale, dir = CATALOGUE_DIR) =>
  path.join(dir, locale ? `messages.${locale}.xlf` : 'messages.xlf');

// ---------------------------------------------------------------------------
// Terra seeds
// ---------------------------------------------------------------------------

/**
 * Reads the seed map (`{ "adw.id": { "package": "<tree>/packages/<pkg>", "key": "Terra.…" } }`)
 * and returns, per locale, the Terra text for each seeded ID. Empty when the
 * reference tree is absent.
 * @returns {{ available: boolean, map: Record<string, {package: string, key: string}>,
 *             lookup: (locale: string, id: string) => string | undefined }}
 */
export function loadTerraSeeds(seedsFile = SEEDS_FILE, referenceDir = REFERENCE_DIR) {
  const raw = JSON.parse(readFileSync(seedsFile, 'utf8'));
  /** @type {Record<string, {package: string, key: string}>} */
  const map = Object.fromEntries(Object.entries(raw).filter(([k]) => !k.startsWith('$')));
  const available = Boolean(referenceDir) && existsSync(referenceDir);
  const cache = new Map();
  const read = (pkg, locale) => {
    const file = path.join(referenceDir, pkg, 'translations', `${locale}.json`);
    if (!cache.has(file)) cache.set(file, existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
    return cache.get(file);
  };
  return {
    available,
    map,
    lookup: (locale, id) => {
      const seed = map[id];
      if (!available || !seed) return undefined;
      const value = read(seed.package, locale)[seed.key];
      return typeof value === 'string' && value !== '' ? value : undefined;
    },
  };
}

/** Terra writes ICU-style `{name}` placeholders; we only seed placeholder-free strings for now. */
const hasTerraPlaceholder = (s) => /\{[^$][^}]*\}/.test(s);

// ---------------------------------------------------------------------------
// Building the catalogue
// ---------------------------------------------------------------------------

function sourceNotes(msg) {
  const notes = [];
  if (msg.description) notes.push({ category: 'description', text: msg.description });
  if (msg.meaning) notes.push({ category: 'meaning', text: msg.meaning });
  for (const f of msg.files) notes.push({ category: 'location', text: f });
  return notes;
}

/**
 * The catalogue as `extract` would write it.
 * @param {(SourceMessage & {files: string[]})[]} messages
 * @param {Map<string, Catalogue>} existing  locale → catalogue on disk
 */
export function buildCatalogues(messages, existing, seeds) {
  /** @type {Map<string | null, Catalogue>} */
  const out = new Map();
  out.set(null, {
    srcLang: SOURCE_LANG,
    units: messages.map((m) => ({ id: m.id, source: m.text, state: 'initial', notes: sourceNotes(m) })),
  });
  for (const locale of LOCALES) {
    const old = new Map((existing.get(locale)?.units ?? []).map((u) => [u.id, u]));
    const units = messages.map((m) => {
      const notes = sourceNotes(m);
      const seed = seeds.map[m.id];
      if (seed) notes.push({ category: 'terra', text: `${seed.package.split('/').pop()} ${seed.key}` });
      /** @type {Unit} */
      const base = { id: m.id, source: m.text, state: 'initial', notes };
      if (SOURCE_LOCALES.includes(locale)) return { ...base, state: 'final', target: m.text };
      const prev = old.get(m.id);
      if (prev && prev.source === m.text && prev.state !== 'initial' && prev.target !== undefined) {
        return { ...base, state: prev.state, target: prev.target };
      }
      const terra = seeds.lookup(locale, m.id);
      if (terra !== undefined && !hasTerraPlaceholder(terra)) return { ...base, state: 'translated', target: terra };
      return base;
    });
    out.set(locale, { srcLang: SOURCE_LANG, trgLang: locale, units });
  }
  return out;
}

function readExisting(dir) {
  /** @type {Map<string | null, Catalogue>} */
  const existing = new Map();
  for (const locale of [null, ...LOCALES]) {
    const file = cataloguePath(locale, dir);
    if (existsSync(file)) existing.set(locale, parseCatalogue(readFileSync(file, 'utf8')));
  }
  return existing;
}

// ---------------------------------------------------------------------------
// Check
// ---------------------------------------------------------------------------

const placeholders = (s) => [...s.matchAll(/\{\$([^}]+)\}/g)].map((m) => m[1]).sort();

/**
 * Compares the catalogue in `dir` with the source messages.
 * @returns {Promise<string[]>} problems; empty when everything is in order
 */
export async function checkCatalogue({
  libraryDir = LIBRARY_DIR,
  dir = CATALOGUE_DIR,
  seedsFile = SEEDS_FILE,
  referenceDir = REFERENCE_DIR,
} = {}) {
  const { messages, problems } = collectSourceMessages(libraryDir);
  const rel = (f) => path.relative(ROOT, f);
  const src = new Map(messages.map((m) => [m.id, m]));
  const seeds = loadTerraSeeds(seedsFile, referenceDir);
  const { Xliff2TranslationParser } = await import('@angular/localize/tools');
  const ngParser = new Xliff2TranslationParser();

  for (const id of Object.keys(seeds.map)) {
    if (!src.has(id)) problems.push(`${rel(seedsFile)}: seed for "${id}", which is not in the source`);
  }

  const expectedFiles = new Set(['messages.xlf', ...LOCALES.map((l) => `messages.${l}.xlf`)]);
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      if (f.endsWith('.xlf') && !expectedFiles.has(f)) problems.push(`${rel(path.join(dir, f))}: not a Terra locale`);
    }
  }

  for (const locale of [null, ...LOCALES]) {
    const file = cataloguePath(locale, dir);
    const name = rel(file);
    if (!existsSync(file)) {
      problems.push(`${name}: missing (run \`npm run i18n\`)`);
      continue;
    }
    const xml = readFileSync(file, 'utf8');
    // Angular must be able to read it the way an app's build would.
    if (locale) {
      const analysis = ngParser.analyze(file, xml);
      if (!analysis.canParse) {
        problems.push(`${name}: Angular cannot read it as XLIFF 2.0`);
        continue;
      }
      const parsed = ngParser.parse(file, xml, analysis.hint);
      for (const d of parsed.diagnostics.messages) {
        if (d.type === 'error') problems.push(`${name}: ${d.message}`);
      }
      if (parsed.locale !== locale) problems.push(`${name}: trgLang is "${parsed.locale}", expected "${locale}"`);
    }
    let cat;
    try {
      cat = parseCatalogue(xml);
    } catch (e) {
      problems.push(`${name}: ${e.message}`);
      continue;
    }
    if (cat.srcLang !== SOURCE_LANG) problems.push(`${name}: srcLang is "${cat.srcLang}", expected "${SOURCE_LANG}"`);
    const seen = new Set();
    for (const u of cat.units) {
      if (seen.has(u.id)) problems.push(`${name}: "${u.id}" appears twice`);
      seen.add(u.id);
      const msg = src.get(u.id);
      if (!msg) {
        problems.push(`${name}: orphaned entry "${u.id}" is no longer in the source (run \`npm run i18n\`)`);
        continue;
      }
      if (u.source !== msg.text) {
        problems.push(`${name}: "${u.id}" source is "${u.source}" but the code says "${msg.text}" (run \`npm run i18n\`)`);
      }
      if (!locale) continue;
      if (!STATES.includes(u.state)) problems.push(`${name}: "${u.id}" has unknown state "${u.state}"`);
      if (u.state === 'initial' && u.target !== undefined) {
        problems.push(`${name}: "${u.id}" has a target but state "initial"; set it to "translated"`);
      }
      if (u.state !== 'initial' && u.target === undefined) {
        problems.push(`${name}: "${u.id}" is "${u.state}" but has no target`);
      }
      if (u.target !== undefined && placeholders(u.target).join() !== placeholders(u.source).join()) {
        problems.push(`${name}: "${u.id}" target placeholders differ from the source`);
      }
      if (SOURCE_LOCALES.includes(locale) && (u.state !== 'final' || u.target !== msg.text)) {
        problems.push(`${name}: "${u.id}" must equal the source with state "final" in a source locale`);
      }
      const terra = seeds.lookup(locale, u.id);
      if (terra !== undefined && !SOURCE_LOCALES.includes(locale) && !hasTerraPlaceholder(terra)) {
        if (u.state === 'initial') {
          problems.push(`${name}: "${u.id}" has a Terra translation ("${terra}") that is not applied (run \`npm run i18n\`)`);
        } else if (u.state === 'translated' && u.target !== terra) {
          problems.push(`${name}: "${u.id}" is "${u.target}" but Terra has "${terra}"; mark a deliberate change "reviewed"`);
        }
      }
    }
    for (const id of src.keys()) {
      if (!seen.has(id)) problems.push(`${name}: "${id}" is missing (run \`npm run i18n\`)`);
    }
  }

  // Anything else extract would rewrite (notes, order, formatting).
  if (!problems.length) {
    const built = buildCatalogues(messages, readExisting(dir), seeds);
    for (const [locale, cat] of built) {
      if (readFileSync(cataloguePath(locale, dir), 'utf8') !== serializeCatalogue(cat)) {
        problems.push(`${rel(cataloguePath(locale, dir))}: not in canonical form (run \`npm run i18n\`)`);
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

export function extract({ libraryDir = LIBRARY_DIR, dir = CATALOGUE_DIR, seedsFile = SEEDS_FILE, referenceDir = REFERENCE_DIR } = {}) {
  const { messages, problems } = collectSourceMessages(libraryDir);
  if (problems.length) return { problems, written: [] };
  const seeds = loadTerraSeeds(seedsFile, referenceDir);
  const existing = readExisting(dir);
  const written = [];
  for (const [locale, cat] of buildCatalogues(messages, existing, seeds)) {
    const file = cataloguePath(locale, dir);
    const xml = serializeCatalogue(cat);
    if (!existsSync(file) || readFileSync(file, 'utf8') !== xml) {
      writeFileSync(file, xml);
      written.push(path.relative(ROOT, file));
    }
  }
  return { problems, written, seedsAvailable: seeds.available, messages };
}

/** English Terra strings equal to a message's text: candidates for the seed map. */
export function suggestSeeds(messages, referenceDir = REFERENCE_DIR) {
  if (!referenceDir || !existsSync(referenceDir)) return [];
  const out = [];
  for (const tree of readdirSync(referenceDir).filter((d) => d.startsWith('terra-'))) {
    const pkgs = path.join(referenceDir, tree, 'packages');
    if (!existsSync(pkgs)) continue;
    for (const pkg of readdirSync(pkgs)) {
      const en = path.join(pkgs, pkg, 'translations', 'en.json');
      if (!existsSync(en)) continue;
      const strings = JSON.parse(readFileSync(en, 'utf8'));
      for (const m of messages) {
        for (const [key, value] of Object.entries(strings)) {
          if (typeof value === 'string' && value.toLowerCase() === m.text.toLowerCase()) {
            out.push({ id: m.id, package: `${tree}/packages/${pkg}`, key, value });
          }
        }
      }
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const cmd = process.argv[2];
  if (cmd === 'extract') {
    const { problems, written, seedsAvailable, messages } = extract();
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exit(1);
    }
    if (!seedsAvailable) console.warn('AC_REFERENCE_DIR not set or missing: Terra seeds were not applied to new messages.');
    console.log(written.length ? `Updated:\n  ${written.join('\n  ')}` : 'Catalogue already up to date.');
    const seeds = loadTerraSeeds();
    const unseeded = suggestSeeds(messages.filter((m) => !seeds.map[m.id]));
    if (unseeded.length) {
      console.log('\nTerra has strings with the same English text. If one means the same thing here,');
      console.log('add it to tools/i18n-terra-seeds.json and run again:');
      for (const s of unseeded) console.log(`  ${s.id}  ←  ${s.package}  ${s.key}  "${s.value}"`);
    }
  } else if (cmd === 'check') {
    const problems = await checkCatalogue();
    if (problems.length) {
      console.error(problems.join('\n'));
      process.exit(1);
    }
    console.log('Translation catalogue is up to date.');
  } else {
    console.error('usage: node tools/i18n.mjs extract | check');
    process.exit(2);
  }
}
