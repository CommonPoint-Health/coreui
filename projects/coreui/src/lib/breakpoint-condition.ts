// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-breakpoint.c, adw_breakpoint_condition_parse() and
// adw_breakpoint_condition_check() (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
//
// Parses libadwaita's breakpoint condition syntax once, then either turns it
// into a CSS media query (viewport breakpoints) or checks it against a size
// (CpuiBreakpointBin):
//
//   min-width: 500px            → (min-width: 500px)
//   max-width: 400sp            → (max-width: 25em)       sp follows text size
//   min-height: 300pt           → (min-height: 300pt)
//   max-aspect-ratio: 4/3       → (max-aspect-ratio: 4/3)
//   a and b or c                → (((a) and (b)) or (c))  first operator binds first
//   a and (b or c)              → ((a) and ((b) or (c)))

const LENGTH = /^(min-width|max-width|min-height|max-height)\s*:\s*(\d+(?:\.\d+)?|\.\d+)\s*(px|pt|sp)?/;
const RATIO = /^(min-aspect-ratio|max-aspect-ratio)\s*:\s*(\d+)(?:\s*\/\s*(\d+))?/;

/**
 * Named conditions, usable wherever a condition is (`*cpuiBreakpoint="'small'"`)
 * and in Sass (`cpui.breakpoint(small)`), in the order "last match wins" reads
 * them (decision 0039). From libadwaita's own breakpoints: 550sp collapses
 * split views, 400sp is a phone. Kept equal to `$breakpoints` in
 * styles/_breakpoints.scss (checked by styles/breakpoints.test.mjs).
 */
export const CPUI_BREAKPOINTS = {
  medium: 'max-width: 550sp',
  small: 'max-width: 400sp',
} as const;

export type BreakpointName = keyof typeof CPUI_BREAKPOINTS;

/** The condition a name stands for, or the condition itself. */
export function resolveBreakpointCondition(condition: string): string {
  const name = condition.trim();
  return Object.hasOwn(CPUI_BREAKPOINTS, name) ? CPUI_BREAKPOINTS[name as BreakpointName] : condition;
}

/** The size of 1sp in em at the default text scale (GTK: 1sp = 1px at 96 dpi, scaled with text). */
const SP_PER_EM = 16;
// adw-length-unit.c: a point is dpi / 72 px and the dpi follows the text scale, so 12 pt = 1 em.
const PT_PER_EM = 12;

export class BreakpointConditionError extends Error {}

export type BreakpointLengthFeature = 'min-width' | 'max-width' | 'min-height' | 'max-height';
export type BreakpointRatioFeature = 'min-aspect-ratio' | 'max-aspect-ratio';
export type BreakpointUnit = 'px' | 'pt' | 'sp';

/** A parsed condition (CpuiBreakpointCondition). */
export type BreakpointCondition =
  | { readonly kind: 'length'; readonly feature: BreakpointLengthFeature; readonly value: number; readonly unit: BreakpointUnit }
  | { readonly kind: 'ratio'; readonly feature: BreakpointRatioFeature; readonly width: number; readonly height: number }
  | { readonly kind: 'and' | 'or'; readonly left: BreakpointCondition; readonly right: BreakpointCondition };

/** What a condition is checked against: a size in CSS px, and the root font size for `sp`. */
export interface BreakpointSize {
  readonly width: number;
  readonly height: number;
  /** px per em of the root element; 16 when unknown. */
  readonly rootFontSize?: number;
}

/** Parses a libadwaita breakpoint condition or a name from CPUI_BREAKPOINTS. Throws BreakpointConditionError on bad syntax. */
export function parseBreakpointCondition(condition: string): BreakpointCondition {
  let pos = 0;
  const src = resolveBreakpointCondition(condition);

  const fail = (what: string): never => {
    throw new BreakpointConditionError(`Invalid breakpoint condition "${src}": ${what} at ${pos}`);
  };
  const skip = () => {
    while (pos < src.length && /\s/.test(src[pos]!)) pos++;
  };

  function single(): BreakpointCondition {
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
      return {
        kind: 'length',
        feature: len[1] as BreakpointLengthFeature,
        value: Number(len[2]),
        unit: (len[3] ?? 'px') as BreakpointUnit,
      };
    }
    const ratio = rest.match(RATIO);
    if (ratio) {
      pos += ratio[0].length;
      return {
        kind: 'ratio',
        feature: ratio[1] as BreakpointRatioFeature,
        width: Number(ratio[2]),
        height: Number(ratio[3] ?? '1'),
      };
    }
    return fail('expected a condition');
  }

  function multi(): BreakpointCondition {
    let left = single();
    for (;;) {
      skip();
      const op = src.slice(pos).match(/^(and|or)\b/);
      if (!op) return left;
      pos += op[1]!.length;
      left = { kind: op[1] as 'and' | 'or', left, right: single() };
    }
  }

  const parsed = multi();
  skip();
  if (pos !== src.length) fail('unexpected character');
  return parsed;
}

/** The media query a parsed condition becomes. */
function breakpointConditionMediaQuery(condition: BreakpointCondition): string {
  switch (condition.kind) {
    case 'length': {
      const { value, unit } = condition;
      const perEm = { px: 0, pt: PT_PER_EM, sp: SP_PER_EM }[unit];
      const css = perEm ? `${+(value / perEm).toFixed(4)}em` : `${value}px`;
      return `(${condition.feature}: ${css})`;
    }
    case 'ratio':
      return `(${condition.feature}: ${condition.width}/${condition.height})`;
    default:
      return `(${breakpointConditionMediaQuery(condition.left)} ${condition.kind} ${breakpointConditionMediaQuery(condition.right)})`;
  }
}

/** Converts a libadwaita breakpoint condition to a media query. Throws on bad syntax. */
export function breakpointConditionToMediaQuery(condition: string): string {
  return breakpointConditionMediaQuery(parseBreakpointCondition(condition));
}

/**
 * A length in CSS px (adw_length_unit_to_px): pt and sp follow the root font size, as the text scale
 * changes libadwaita's dpi; at 16px, pt is 96 / 72 px and sp is 1 px.
 */
export function breakpointLengthToPx(value: number, unit: BreakpointUnit, rootFontSize = SP_PER_EM): number {
  switch (unit) {
    case 'px':
      return value;
    case 'pt':
      return (value / PT_PER_EM) * rootFontSize;
    case 'sp':
      return (value / SP_PER_EM) * rootFontSize;
  }
}

/** adw_breakpoint_condition_check: whether a size meets the condition. Bounds are inclusive. */
export function evaluateBreakpointCondition(condition: BreakpointCondition, size: BreakpointSize): boolean {
  switch (condition.kind) {
    case 'length': {
      const px = breakpointLengthToPx(condition.value, condition.unit, size.rootFontSize);
      switch (condition.feature) {
        case 'min-width':
          return size.width >= px;
        case 'max-width':
          return size.width <= px;
        case 'min-height':
          return size.height >= px;
        case 'max-height':
          return size.height <= px;
      }
      break;
    }
    case 'ratio': {
      // Compared crosswise, as libadwaita does, so no division by a zero height.
      const lhs = size.width * condition.height;
      const rhs = size.height * condition.width;
      return condition.feature === 'min-aspect-ratio' ? lhs >= rhs : lhs <= rhs;
    }
    case 'and':
      return evaluateBreakpointCondition(condition.left, size) && evaluateBreakpointCondition(condition.right, size);
    case 'or':
      return evaluateBreakpointCondition(condition.left, size) || evaluateBreakpointCondition(condition.right, size);
  }
}
