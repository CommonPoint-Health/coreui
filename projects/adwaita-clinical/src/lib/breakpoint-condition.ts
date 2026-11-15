// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-breakpoint.c, adw_breakpoint_condition_parse() (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
//
// Parses libadwaita's breakpoint condition syntax and turns it into a CSS
// media query:
//
//   min-width: 500px            → (min-width: 500px)
//   max-width: 400sp            → (max-width: 25em)       sp follows text size
//   min-height: 300pt           → (min-height: 300pt)
//   max-aspect-ratio: 4/3       → (max-aspect-ratio: 4/3)
//   a and b or c                → (((a) and (b)) or (c))  first operator binds first
//   a and (b or c)              → ((a) and ((b) or (c)))
//
// Conditions apply to the viewport (libadwaita: the window).

const LENGTH = /^(min-width|max-width|min-height|max-height)\s*:\s*(\d+(?:\.\d+)?|\.\d+)\s*(px|pt|sp)?/;
const RATIO = /^(min-aspect-ratio|max-aspect-ratio)\s*:\s*(\d+)(?:\s*\/\s*(\d+))?/;

/** The size of 1sp in em at the default text scale (GTK: 1sp = 1px at 96 dpi, scaled with text). */
const SP_PER_EM = 16;

export class BreakpointConditionError extends Error {}

/** Converts a libadwaita breakpoint condition to a media query. Throws on bad syntax. */
export function breakpointConditionToMediaQuery(condition: string): string {
  let pos = 0;
  const src = condition;

  const fail = (what: string): never => {
    throw new BreakpointConditionError(`Invalid breakpoint condition "${src}": ${what} at ${pos}`);
  };
  const skip = () => {
    while (pos < src.length && /\s/.test(src[pos]!)) pos++;
  };

  function single(): string {
    skip();
    if (src[pos] === '(') {
      pos++;
      const inner = multi();
      skip();
      if (src[pos] !== ')') fail('expected ")"');
      pos++;
      return inner;
    }
    const rest = src.slice(pos);
    const len = rest.match(LENGTH);
    if (len) {
      pos += len[0].length;
      const value = Number(len[2]);
      const unit = len[3] ?? 'px';
      const css = unit === 'sp' ? `${+(value / SP_PER_EM).toFixed(4)}em` : `${value}${unit}`;
      return `(${len[1]}: ${css})`;
    }
    const ratio = rest.match(RATIO);
    if (ratio) {
      pos += ratio[0].length;
      return `(${ratio[1]}: ${ratio[2]}/${ratio[3] ?? '1'})`;
    }
    return fail('expected a condition');
  }

  function multi(): string {
    let left = single();
    for (;;) {
      skip();
      const op = src.slice(pos).match(/^(and|or)\b/);
      if (!op) return left;
      pos += op[1]!.length;
      left = `(${left} ${op[1]} ${single()})`;
    }
  }

  const query = multi();
  skip();
  if (pos !== src.length) fail('unexpected character');
  return query;
}
