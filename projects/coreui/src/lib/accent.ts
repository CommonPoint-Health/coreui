// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-accent-color.c and adw-style-manager.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, DestroyRef, Injectable, InjectionToken, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AccentAaPolicy, Rgba, accentColors, formatColor, parseColor } from './color';
import { ACCENT_STORAGE } from './preference-storage';

/** GNOME's nine accents, emitted as `--accent-<name>` presets by the Sass build. */
export const CPUI_ACCENTS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'slate'] as const;
export type CpuiAccent = (typeof CPUI_ACCENTS)[number];

/** The accent value that follows the OS accent colour (CpuiStyleManager:system-supports-accent-colors). */
export const SYSTEM_ACCENT = 'system';

export interface AccentConfig {
  /**
   * Preset names available at runtime besides GNOME's (the keys of
   * `$accent-presets` in the app's Sass configuration).
   */
  presets?: readonly string[];
  /** Display names for the org presets in `presets` (e.g. `{ 'org-navy': 'Navy' }`); default: the name. */
  presetLabels?: Readonly<Record<string, string>>;
  /**
   * The preset the Sass `$accent` names (default `'blue'`, libadwaita's
   * default). Lets the settings show which preset is in effect before the
   * user picks one. `null` when `$accent` is a custom colour.
   */
  defaultPreset?: string | null;
  /** Must match the Sass `$accent-aa-policy`. Default `'darken-fill'`. */
  aaPolicy?: AccentAaPolicy;
}

export const ACCENT_CONFIG = new InjectionToken<AccentConfig>('cpui.accent-config', {
  providedIn: 'root',
  factory: () => ({}),
});

/**
 * Runtime accent colour. With no override, the accent is the build-time
 * default (`$accent`). A preset name switches to that preset's AA-checked
 * fill and text colour; any other colour goes through the same AA policy as
 * the Sass build (CLAUDE.md §6.5) before it is applied.
 *
 * `'system'` follows the OS accent colour through the CSS `AccentColor`
 * system colour where the browser supports it (also through the AA policy,
 * re-read when the window regains focus), and the build default elsewhere.
 *
 * `setAccent()` / `reset()` save the choice through ACCENT_STORAGE
 * (localStorage by default); `provideCommonPointHealthCoreUI()` restores it.
 */
@Injectable({ providedIn: 'root' })
export class AccentService {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(ACCENT_CONFIG);
  private readonly storage = inject(ACCENT_STORAGE);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private removeFocusListener: (() => void) | null = null;

  /** The current override: a preset name, `'system'`, a colour, or `null` for the build default. */
  readonly accent = signal<string | null>(null);

  /** Preset names available at runtime. */
  readonly presets: readonly string[] = [...CPUI_ACCENTS, ...(this.config.presets ?? [])];

  /** The preset the build default (`$accent`) names, or null for a custom colour. */
  readonly defaultPreset: string | null = this.config.defaultPreset === undefined ? 'blue' : this.config.defaultPreset;

  /**
   * Whether the browser can report the OS accent colour (CSS `AccentColor`).
   * Always false outside the browser.
   */
  readonly systemAccentSupported: boolean = this.isBrowser && supportsAccentColor(this.document);

  /**
   * The preset in effect, for a picker: the override if it is a preset, the
   * default preset with no override (or `'system'` where unsupported),
   * `'system'` while following the OS, otherwise null (a custom colour).
   */
  readonly selected = computed<string | null>(() => {
    const accent = this.accent();
    if (accent === null) return this.defaultPreset;
    if (accent === SYSTEM_ACCENT) return this.systemAccentSupported ? SYSTEM_ACCENT : this.defaultPreset;
    return this.presets.includes(accent) ? accent : null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.removeFocusListener?.());
  }

  /**
   * Sets the accent to a preset name, `'system'` or a colour (`#rrggbb`,
   * `rgb()`), and saves it unless `persist` is false. Throws for anything else.
   */
  setAccent(accent: string, options: { persist?: boolean } = {}): Promise<void> {
    if (accent === SYSTEM_ACCENT) {
      this.applySystem();
      this.watchSystem();
    } else {
      this.apply(accent);
      this.unwatchSystem();
    }
    this.accent.set(accent);
    return options.persist === false ? Promise.resolve() : Promise.resolve(this.storage.set('accent', accent));
  }

  /** Returns to the build-time default accent and saves that choice. */
  reset(options: { persist?: boolean } = {}): Promise<void> {
    this.clear();
    this.unwatchSystem();
    this.accent.set(null);
    return options.persist === false ? Promise.resolve() : Promise.resolve(this.storage.set('accent', 'default'));
  }

  /**
   * Loads the saved accent, if any (called by provideCommonPointHealthCoreUI at
   * startup). Resolves to whether one was restored; invalid values are ignored.
   */
  async restore(): Promise<boolean> {
    const saved = await this.storage.get('accent');
    if (!saved) return false;
    if (saved === 'default') {
      void this.reset({ persist: false });
      return true;
    }
    try {
      void this.setAccent(saved, { persist: false });
      return true;
    } catch {
      return false;
    }
  }

  private apply(accent: string): void {
    const style = this.document.documentElement.style;
    if (this.presets.includes(accent)) {
      style.setProperty('--accent-bg-color', `var(--accent-${accent})`);
      style.setProperty('--accent-fg-color', `var(--accent-${accent}-fg)`);
      return;
    }
    const source = parseColor(accent);
    if (!source || source.a < 1) {
      throw new Error(`AccentService: "${accent}" is not a preset, 'system' or an opaque hex/rgb() colour.`);
    }
    this.applyColor(source);
  }

  private applyColor(source: Rgba): void {
    const style = this.document.documentElement.style;
    const { bg, fg } = accentColors(source, this.config.aaPolicy ?? 'darken-fill');
    style.setProperty('--accent-bg-color', formatColor(bg));
    style.setProperty('--accent-fg-color', formatColor(fg));
  }

  private clear(): void {
    const style = this.document.documentElement.style;
    style.removeProperty('--accent-bg-color');
    style.removeProperty('--accent-fg-color');
  }

  /** Applies the OS accent through the AA policy, or the build default where it cannot be read. */
  private applySystem(): void {
    const source = this.systemAccentSupported ? resolveAccentColor(this.document) : null;
    if (source) this.applyColor(source);
    else this.clear();
  }

  // The OS accent can change while the page is open, with no event for it:
  // read it again when the window regains focus.
  private watchSystem(): void {
    if (this.removeFocusListener || !this.systemAccentSupported) return;
    const view = this.document.defaultView;
    if (!view) return;
    const onFocus = () => {
      if (this.accent() === SYSTEM_ACCENT) this.applySystem();
    };
    view.addEventListener('focus', onFocus);
    this.removeFocusListener = () => view.removeEventListener('focus', onFocus);
  }

  private unwatchSystem(): void {
    this.removeFocusListener?.();
    this.removeFocusListener = null;
  }
}

function supportsAccentColor(doc: Document): boolean {
  const css = doc.defaultView?.CSS;
  return typeof css?.supports === 'function' && css.supports('color', 'AccentColor');
}

/** The computed sRGB value of `AccentColor`, or null if the browser does not resolve it. */
function resolveAccentColor(doc: Document): Rgba | null {
  const view = doc.defaultView;
  const probe = doc.createElement('span');
  probe.style.color = 'AccentColor';
  probe.style.display = 'none';
  doc.documentElement.appendChild(probe);
  try {
    const value = view?.getComputedStyle(probe).color ?? '';
    const color = parseColor(value);
    return color && color.a >= 1 ? color : null;
  } finally {
    probe.remove();
  }
}
