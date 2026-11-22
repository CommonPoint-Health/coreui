// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkaccelgroup.c (gtk_accelerator_parse) and gtk/gtkshortcuttrigger.c
// (gtk_keyval_trigger_match) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
//
// Matches keyboard events against GTK accelerator strings. Only single combinations can be
// matched (`<Primary>n`, `<Shift>Tab`, alternatives separated by spaces); sequences (`a+b`),
// ranges (`1...9`) and keys pressed together (`a&b`) are for display only and never match.

/** The modifiers an accelerator names, with `<Primary>` resolved for the platform. */
interface Combination {
  readonly ctrl: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly meta: boolean;
  /** Event `key` values that match, lower-cased. */
  readonly keys: readonly string[];
  /** Event `code` values that match too (letters and digits, whatever the layout or Option key types). */
  readonly codes: readonly string[];
  /** Whether Shift must be compared: not for characters that Shift itself produces (`<Control>question`). */
  readonly strictShift: boolean;
}

// GDK keysym names → KeyboardEvent.key values (lower-cased).
const NAMED: Record<string, string> = {
  return: 'enter',
  kp_enter: 'enter',
  escape: 'escape',
  tab: 'tab',
  iso_left_tab: 'tab',
  backspace: 'backspace',
  delete: 'delete',
  insert: 'insert',
  home: 'home',
  end: 'end',
  page_up: 'pageup',
  page_down: 'pagedown',
  left: 'arrowleft',
  right: 'arrowright',
  up: 'arrowup',
  down: 'arrowdown',
  space: ' ',
  menu: 'contextmenu',
};

// Keysym names of printable characters.
const CHARACTERS: Record<string, string> = {
  question: '?',
  slash: '/',
  backslash: '\\',
  comma: ',',
  period: '.',
  plus: '+',
  minus: '-',
  equal: '=',
  bracketleft: '[',
  bracketright: ']',
  braceleft: '{',
  braceright: '}',
  semicolon: ';',
  apostrophe: "'",
  quotedbl: '"',
  grave: '`',
  asciitilde: '~',
  exclam: '!',
  at: '@',
  numbersign: '#',
  dollar: '$',
  percent: '%',
  asciicircum: '^',
  ampersand: '&',
  asterisk: '*',
  parenleft: '(',
  parenright: ')',
  underscore: '_',
  colon: ':',
  less: '<',
  greater: '>',
  bar: '|',
};

const cache = new Map<string, readonly Combination[]>();

/** Whether the platform's primary modifier is ⌘ (Apple systems), as AdwShortcutLabel decides it. */
export function isApplePlatform(navigator: { platform?: string } | undefined): boolean {
  return /Mac|iPhone|iPad/.test(navigator?.platform ?? '');
}

/** Parses an accelerator's alternatives into combinations that can be matched (none if display-only). */
function combinations(accelerator: string, apple: boolean): readonly Combination[] {
  const id = `${apple ? 'a' : 'o'}:${accelerator}`;
  let found = cache.get(id);
  if (!found) {
    found = accelerator
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((alt) => combination(alt, apple))
      .filter((c): c is Combination => c !== null);
    cache.set(id, found);
  }
  return found;
}

function combination(accel: string, apple: boolean): Combination | null {
  let ctrl = false;
  let alt = false;
  let shift = false;
  let meta = false;
  let rest = accel;
  for (let m = /^<([A-Za-z]+)>/.exec(rest); m; m = /^<([A-Za-z]+)>/.exec(rest)) {
    switch (m[1]!.toLowerCase()) {
      case 'primary':
        if (apple) meta = true;
        else ctrl = true;
        break;
      case 'control':
      case 'ctrl':
        ctrl = true;
        break;
      case 'alt':
        alt = true;
        break;
      case 'shift':
        shift = true;
        break;
      case 'meta':
      case 'super':
      case 'hyper':
        meta = true;
        break;
      default:
        return null;
    }
    rest = rest.slice(m[0].length);
  }
  // Sequences, ranges and simultaneous keys are display-only; a lone "+" or "&" is not valid either.
  if (!rest || /\.\.\.|[+&]/.test(rest)) return null;
  const name = rest.toLowerCase();
  if (NAMED[name] !== undefined) {
    return { ctrl, alt, shift, meta, keys: [NAMED[name]!], codes: [], strictShift: true };
  }
  if (/^f([1-9]|1\d|2[0-4])$/.test(name)) {
    return { ctrl, alt, shift, meta, keys: [name], codes: [], strictShift: true };
  }
  if (/^[a-z]$/.test(name)) {
    return { ctrl, alt, shift, meta, keys: [name], codes: [`Key${name.toUpperCase()}`], strictShift: true };
  }
  if (/^[0-9]$/.test(name)) {
    return { ctrl, alt, shift, meta, keys: [name], codes: [`Digit${name}`, `Numpad${name}`], strictShift: true };
  }
  const char = CHARACTERS[name] ?? ([...rest].length === 1 ? rest : undefined);
  if (char === undefined) return null;
  // As gtk_keyval_trigger_match: Shift used to type the character is consumed, so
  // `<Control>question` matches Ctrl+Shift+/ on a US layout; an explicit <Shift> still has to be held.
  return { ctrl, alt, shift, meta, keys: [char.toLowerCase()], codes: [], strictShift: shift };
}

/**
 * Whether a keyboard event is the shortcut an accelerator names, in GTK's
 * accelerator format (as AdwShortcutLabel shows it). `<Primary>` is ⌘ on Apple
 * systems and Ctrl elsewhere. Alternatives (`<Primary>q <Primary>w`) match if
 * any does; sequences, ranges and keys pressed together never match.
 */
export function matchAccelerator(event: KeyboardEvent, accelerator: string, options: { apple?: boolean } = {}): boolean {
  if (!event.key) return false;
  const key = event.key.toLowerCase();
  // The physical key counts only when the typed one is not a Latin letter or digit (a Cyrillic
  // layout, a character typed with Option), so a remapped layout never matches two shortcuts.
  const byCode = !/^[a-z0-9]$/.test(key);
  return combinations(accelerator, !!options.apple).some(
    (c) =>
      c.ctrl === event.ctrlKey &&
      c.alt === event.altKey &&
      c.meta === event.metaKey &&
      (c.strictShift ? c.shift === event.shiftKey : !c.shift || event.shiftKey) &&
      (c.keys.includes(key) || (byCode && c.codes.includes(event.code))),
  );
}

/** Whether an accelerator has at least one combination that can be matched. */
export function isBindableAccelerator(accelerator: string): boolean {
  return combinations(accelerator, false).length > 0;
}
