// SPDX-License-Identifier: LGPL-3.0-or-later
// @ts-check
//
// Inline-template processor for components whose templates interpolate shared
// fragments (`${ROW_ACTIVATOR}`, `${ROW_TITLE}`). angular-eslint passes the raw
// template text to Angular's parser, which rejects `${…}`, so those components
// were not template-linted at all. This wraps its processor:
//  - each `${NAME}` inside a component template is blanked to spaces of the same
//    length, so reported positions still map onto the source file;
//  - each fragment (`export const NAME = \`…\`` holding markup) is linted as a
//    template of its own, so the shared markup is checked once, where it lives.
// The TypeScript block is passed on unchanged.

import angular from 'angular-eslint';

const inner = angular.processInlineTemplates;
const FRAGMENT = /export const ([A-Z][A-Z0-9_]*) = `((?:[^`$]|\$(?!\{))*)`;/g;
const INTERPOLATION = /\$\{[A-Z][A-Z0-9_]*\}/g;

/** @type {Map<string, { count: number; fragments: { line: number; column: number }[] }>} */
const files = new Map();

/** Line (1-based) and column (0-based) of an offset. */
function position(text, offset) {
  const before = text.slice(0, offset);
  const line = before.split('\n').length;
  return { line, column: offset - (before.lastIndexOf('\n') + 1) };
}

/** @type {import('eslint').Linter.Processor} */
export const processTemplateFragments = {
  meta: { name: 'template-fragments' },
  supportsAutofix: false,
  preprocess(text, filename) {
    const blanked = text.replace(INTERPOLATION, (m) => ' '.repeat(m.length));
    const blocks = inner.preprocess(blanked, filename);
    blocks[0] = text;
    const fragments = [];
    for (const m of text.matchAll(FRAGMENT)) {
      if (!m[2].includes('<')) continue;
      const start = /** @type {number} */ (m.index) + m[0].indexOf('`') + 1;
      fragments.push(position(text, start));
      blocks.push({ text: m[2], filename: `fragment-${m[1]}.component.html` });
    }
    files.set(filename, { count: blocks.length - fragments.length, fragments });
    return blocks;
  },
  postprocess(messages, filename) {
    const file = files.get(filename);
    files.delete(filename);
    if (!file) return inner.postprocess(messages, filename);
    const own = inner.postprocess(messages.slice(0, file.count), filename);
    const fromFragments = messages.slice(file.count).flatMap((list, i) => {
      const at = file.fragments[i];
      const move = (line, column) =>
        line === 1 ? { line: at.line, column: column + at.column } : { line: line + at.line - 1, column };
      return list.map((message) => {
        const { fix: _fix, suggestions: _suggestions, ...rest } = message;
        const start = move(message.line, message.column);
        const end = message.endLine === undefined ? {} : move(message.endLine, message.endColumn ?? 1);
        return { ...rest, ...start, ...(message.endLine === undefined ? {} : { endLine: end.line, endColumn: end.column }) };
      });
    });
    return [...own, ...fromFragments];
  },
};
