// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-shortcut-label.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Directionality } from '@angular/cdk/bidi';
import { __CpuiShortcutsStyles } from './shortcuts-styles';
import { __loadStyles, __isApplePlatform } from 'commonpoint-health-coreui';

/** A piece of a shortcut label: a keycap, or a dimmed separator. */
export type ShortcutPart = { kind: 'key'; text: string } | { kind: 'dim'; text: string };

// gtk_accelerator_get_label / display_shortcut key labels (GTK's "keyboard label" context).
const LABELS: Record<string, () => string> = {
  shift: () => $localize`:@@cpui.key.shift:Shift`,
  control: () => $localize`:@@cpui.key.ctrl:Ctrl`,
  ctrl: () => $localize`:@@cpui.key.ctrl:Ctrl`,
  alt: () => $localize`:@@cpui.key.alt:Alt`,
  meta: () => $localize`:@@cpui.key.meta:Meta`,
  super: () => $localize`:@@cpui.key.super:Super`,
  hyper: () => $localize`:@@cpui.key.hyper:Hyper`,
  space: () => $localize`:@@cpui.key.space:Space`,
  return: () => $localize`:@@cpui.key.enter:Enter`,
  kp_enter: () => $localize`:@@cpui.key.enter:Enter`,
  escape: () => $localize`:@@cpui.key.esc:Esc`,
  tab: () => $localize`:@@cpui.key.tab:Tab`,
  backspace: () => $localize`:@@cpui.key.backspace:Backspace`,
  delete: () => $localize`:@@cpui.key.delete:Delete`,
  insert: () => $localize`:@@cpui.key.insert:Insert`,
  home: () => $localize`:@@cpui.key.home:Home`,
  end: () => $localize`:@@cpui.key.end:End`,
  page_up: () => $localize`:@@cpui.key.page-up:Page Up`,
  page_down: () => $localize`:@@cpui.key.page-down:Page Down`,
  backslash: () => $localize`:@@cpui.key.backslash:Backslash`,
};

// Keysyms shown as a character (gdk_keyval_to_unicode).
const SYMBOLS: Record<string, string> = {
  left: '←',
  right: '→',
  up: '↑',
  down: '↓',
  question: '?',
  slash: '/',
  comma: ',',
  period: '.',
  plus: '+',
  minus: '-',
  equal: '=',
  bracketleft: '[',
  bracketright: ']',
  semicolon: ';',
  apostrophe: "'",
  grave: '`',
  exclam: '!',
  at: '@',
  numbersign: '#',
  dollar: '$',
  percent: '%',
  asterisk: '*',
  parenleft: '(',
  parenright: ')',
  underscore: '_',
  colon: ':',
  less: '<',
  greater: '>',
};

const MODIFIER_ORDER = ['super', 'hyper', 'control', 'alt', 'shift', 'meta'];

/** Parses one accelerator (`<Control><Shift>n`) into its key labels, modifiers first (display_shortcut). */
function combination(accel: string, apple: boolean): string[] | null {
  const mods = new Set<string>();
  let rest = accel.trim();
  for (let m = /^<([A-Za-z]+)>/.exec(rest); m; m = /^<([A-Za-z]+)>/.exec(rest)) {
    let name = m[1]!.toLowerCase();
    if (name === 'primary') name = apple ? 'meta' : 'control';
    if (name === 'ctrl') name = 'control';
    mods.add(name);
    rest = rest.slice(m[0].length);
  }
  if (!rest) return null;
  const out = MODIFIER_ORDER.filter((m) => mods.has(m)).map((m) => (apple && m === 'meta' ? '⌘' : LABELS[m]!()));
  const key = rest.toLowerCase();
  const label = LABELS[key]?.() ?? SYMBOLS[key] ?? (/^f\d{1,2}$/.test(key) ? rest.toUpperCase() : rest.length === 1 ? rest.toUpperCase() : rest.replace(/_/g, ' '));
  out.push(label);
  return out;
}

/** The parts of a GTK accelerator string (rebuild: alternatives, ranges, sequences, combinations). */
export function parseAccelerator(accelerator: string, options: { rtl?: boolean; apple?: boolean } = {}): {
  parts: ShortcutPart[];
  label: string;
} {
  const parts: ShortcutPart[] = [];
  const spoken: string[] = [];
  const keys = (accel: string): boolean => {
    // `&`: keys pressed together, each shown in full (parse_combination).
    for (const piece of accel.split('&')) {
      const labels = combination(piece, !!options.apple);
      if (!labels) return false;
      for (const text of labels) parts.push({ kind: 'key', text });
      spoken.push(labels.join('+'));
    }
    return true;
  };
  const sequence = (str: string): boolean =>
    str.split('+').every((accel, i) => {
      if (i > 0) {
        const arrow = options.rtl ? '←' : '→';
        parts.push({ kind: 'dim', text: arrow });
        spoken.push(arrow);
      }
      return keys(accel);
    });
  const range = (str: string): boolean => {
    const at = str.indexOf('...');
    if (at < 0) return sequence(str);
    if (!sequence(str.slice(0, at))) return false;
    parts.push({ kind: 'dim', text: '⋯' });
    spoken.push('…');
    return sequence(str.slice(at + 3));
  };
  accelerator
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .every((alt, i) => {
      if (i > 0) {
        parts.push({ kind: 'dim', text: '/' });
        spoken.push(' ');
      }
      return range(alt);
    });
  return { parts, label: spoken.join('').replace(/ {2,}/g, ' ') };
}

/**
 * A keyboard shortcut drawn as keycaps (CpuiShortcutLabel).
 *
 * ```html
 * <cpui-shortcut-label [accelerator]="'<Primary>n'" />
 * <cpui-shortcut-label [accelerator]="'<Alt>1...9'" />
 * <cpui-shortcut-label [accelerator]="'<Shift>Tab Tab'" />   <!-- alternatives -->
 * ```
 *
 * GTK's accelerator syntax: modifiers in angle brackets, `<Primary>` is Ctrl
 * (⌘ on Apple systems); space-separated alternatives (shown with "/"),
 * `...` ranges, `+` sequences (arrows), `&` keys pressed together. Screen
 * readers get the shortcut as text ("Ctrl+N"); the keycaps are hidden from them.
 * Bind the string: a static `<…>` attribute value trips Angular's runtime
 * (JIT) template compiler.
 */
@Component({
  selector: 'cpui-shortcut-label',
  exportAs: 'cpuiShortcutLabel',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-shortcut-label' },
  template: `
    @if (parsed().parts.length) {
      <span class="keys" aria-hidden="true">
        @for (p of parsed().parts; track $index) {
          <span [class]="p.kind === 'key' ? 'keycap' : 'separator'">{{ p.text }}</span>
        }
      </span>
      <span class="visually-hidden">{{ parsed().label }}</span>
    } @else {
      <span class="separator">{{ disabledText() }}</span>
    }
  `,
})
export class CpuiShortcutLabel {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiShortcutsStyles);
  private readonly dir = inject(Directionality);
  private readonly apple = __isApplePlatform(inject(DOCUMENT).defaultView?.navigator);

  /** The shortcut, in GTK's accelerator format (CpuiShortcutLabel:accelerator). */
  readonly accelerator = input('');
  /** Shown when there is no shortcut (CpuiShortcutLabel:disabled-text). */
  readonly disabledText = input($localize`:@@cpui.shortcut-label.disabled:Disabled`);

  protected readonly parsed = computed(() =>
    parseAccelerator(this.accelerator(), { rtl: this.dir.value === 'rtl', apple: this.apple }),
  );
}
