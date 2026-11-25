// SPDX-License-Identifier: LGPL-3.0-or-later
//
// i18n-po.mjs
//
// Reads GNU gettext catalogues (.po) from libadwaita and GTK, so tools/i18n.mjs
// can seed messages whose English text is GNOME's own (decision 0050).
// Only what the seeding needs: msgctxt, msgid, msgid_plural, msgstr / msgstr[n],
// multi-line strings, the `fuzzy` flag and `#:` references. Obsolete entries
// (`#~`) are ignored.

/**
 * @typedef {{ msgctxt?: string, msgid: string, msgidPlural?: string, msgstr: string[],
 *             fuzzy: boolean, refs: string[] }} PoEntry
 */

/** Unescapes one quoted PO string (without the quotes). */
function unquote(s) {
  return s.replace(/\\(["\\nt])/g, (_, c) => ({ n: '\n', t: '\t', '"': '"', '\\': '\\' })[c]);
}

/**
 * Parses a .po file.
 * @param {string} text
 * @returns {PoEntry[]}
 */
export function parsePo(text) {
  /** @type {PoEntry[]} */
  const entries = [];
  /** @type {any} */
  let cur = null;
  /** @type {string | null} */
  let field = null;
  const flush = () => {
    if (cur && cur.msgid !== undefined) {
      const msgstr = [];
      for (const [k, v] of Object.entries(cur.str)) msgstr[Number(k)] = v;
      entries.push({
        ...(cur.msgctxt !== undefined ? { msgctxt: cur.msgctxt } : {}),
        msgid: cur.msgid,
        ...(cur.msgidPlural !== undefined ? { msgidPlural: cur.msgidPlural } : {}),
        msgstr,
        fuzzy: cur.fuzzy,
        refs: cur.refs,
      });
    }
    cur = null;
    field = null;
  };
  const start = () => {
    if (!cur) cur = { str: {}, fuzzy: false, refs: [] };
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '') {
      flush();
      continue;
    }
    if (line.startsWith('#~')) continue;
    if (line.startsWith('#')) {
      // A comment after a complete entry starts the next one.
      if (cur && cur.msgid !== undefined && field && field.startsWith('msgstr')) flush();
      start();
      if (line.startsWith('#,') && /\bfuzzy\b/.test(line)) cur.fuzzy = true;
      if (line.startsWith('#:')) cur.refs.push(...line.slice(2).trim().split(/\s+/));
      continue;
    }
    const m = /^(msgctxt|msgid_plural|msgid|msgstr(?:\[(\d+)\])?)\s+"(.*)"$/.exec(line);
    if (m) {
      if (m[1] === 'msgctxt' || (m[1] === 'msgid' && cur?.msgid !== undefined)) {
        if (cur && cur.msgid !== undefined) flush();
      }
      start();
      const value = unquote(m[3]);
      if (m[1] === 'msgctxt') (cur.msgctxt = value), (field = 'msgctxt');
      else if (m[1] === 'msgid') (cur.msgid = value), (field = 'msgid');
      else if (m[1] === 'msgid_plural') (cur.msgidPlural = value), (field = 'msgidPlural');
      else {
        const i = m[2] ?? '0';
        cur.str[i] = value;
        field = `msgstr${i}`;
      }
      continue;
    }
    const cont = /^"(.*)"$/.exec(line);
    if (cont && cur && field) {
      const value = unquote(cont[1]);
      if (field.startsWith('msgstr')) cur.str[field.slice(6)] += value;
      else cur[field] += value;
    }
  }
  flush();
  return entries;
}

/** Index of a parsed catalogue by context and msgid. */
export const poKey = (msgctxt, msgid) => `${msgctxt ?? ''}\u0004${msgid}`;

/**
 * Removes a GTK mnemonic underscore (`_Show Text` → `Show Text`; `__` stays `_`).
 * Also drops a CJK-style `(_X)` suffix.
 */
export const stripMnemonic = (s) =>
  s.replace(/\s*\(_[A-Za-z0-9]\)/g, '').replace(/__|_(?=\S)/g, (m) => (m === '__' ? '_' : ''));

/**
 * The printf conversions in a GNOME string, in argument order:
 * `%s`, `%d`, `%u`, `%i`, `%f`, `%g`, optionally positional (`%2$s`) and with
 * flags, width, precision or `l`/`h` modifiers. `%%` is a literal percent sign, and so
 * is `%` with only flags before the second `%` (`% %`, a typo some catalogues
 * have; glibc's printf prints it as `%`).
 * @returns {{ start: number, end: number, index: number }[]} index is 1-based
 */
export function printfConversions(s) {
  const out = [];
  let next = 1;
  const re = /%(?:[-+ #0']*%|(?:(\d+)\$)?[-+ #0']*\d*(?:\.\d+)?(?:hh|h|ll|l|z|j|t|L|I64)?([sdiufFgGeExXc]))/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[0].endsWith('%')) continue;
    out.push({ start: m.index, end: m.index + m[0].length, index: m[1] ? Number(m[1]) : next++ });
  }
  return out;
}

/**
 * Converts a GNOME string to our placeholder form, giving the n-th printf
 * argument the n-th name in `names`. Returns undefined when the conversions
 * do not fit (wrong count, unknown index).
 * @param {string} s
 * @param {string[]} names our placeholder names in source order
 */
export function printfToPlaceholders(s, names) {
  const conv = printfConversions(s);
  if (conv.length !== names.length) return undefined;
  if (conv.some((c) => c.index < 1 || c.index > names.length)) return undefined;
  if (new Set(conv.map((c) => c.index)).size !== conv.length) return undefined;
  let out = '';
  let pos = 0;
  for (const c of conv) {
    out += literal(s.slice(pos, c.start)) + `{$${names[c.index - 1]}}`;
    pos = c.end;
  }
  return out + literal(s.slice(pos));
}

/** Text between conversions: `%%` (and `% %`) print as `%`. */
const literal = (s) => s.replace(/%[-+ #0']*%/g, '%');
