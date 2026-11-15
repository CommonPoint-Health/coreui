// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-accent-color.c and adw-style-manager.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, Injectable, InjectionToken, inject, signal } from '@angular/core';
import { AccentAaPolicy, accentColors, formatColor, parseColor } from './color';

/** GNOME's nine accents, emitted as `--accent-<name>` presets by the Sass build. */
export const GNOME_ACCENTS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'slate'] as const;
export type GnomeAccent = (typeof GNOME_ACCENTS)[number];

export interface AccentConfig {
  /**
   * Preset names available at runtime besides GNOME's (the keys of
   * `$accent-presets` in the app's Sass configuration).
   */
  presets?: readonly string[];
  /** Must match the Sass `$accent-aa-policy`. Default `'darken-fill'`. */
  aaPolicy?: AccentAaPolicy;
}

export const ACCENT_CONFIG = new InjectionToken<AccentConfig>('adw.accent-config', {
  providedIn: 'root',
  factory: () => ({}),
});

/**
 * Runtime accent colour. With no override, the accent is the build-time
 * default (`$accent`). A preset name switches to that preset's AA-checked
 * fill and text colour; any other colour goes through the same AA policy as
 * the Sass build (CLAUDE.md §6.5) before it is applied.
 */
@Injectable({ providedIn: 'root' })
export class AccentService {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(ACCENT_CONFIG);

  /** The current override: a preset name, a colour, or `null` for the build default. */
  readonly accent = signal<string | null>(null);

  /** Preset names available at runtime. */
  readonly presets: readonly string[] = [...GNOME_ACCENTS, ...(this.config.presets ?? [])];

  /**
   * Sets the accent to a preset name or a colour (`#rrggbb`, `rgb()`).
   * Throws for anything else.
   */
  setAccent(accent: string): void {
    const style = this.document.documentElement.style;
    if (this.presets.includes(accent)) {
      style.setProperty('--accent-bg-color', `var(--accent-${accent})`);
      style.setProperty('--accent-fg-color', `var(--accent-${accent}-fg)`);
    } else {
      const source = parseColor(accent);
      if (!source || source.alpha < 1) {
        throw new Error(`AccentService: "${accent}" is not a preset or an opaque hex/rgb() colour.`);
      }
      const { bg, fg } = accentColors(source, this.config.aaPolicy ?? 'darken-fill');
      style.setProperty('--accent-bg-color', formatColor(bg));
      style.setProperty('--accent-fg-color', formatColor(fg));
    }
    this.accent.set(accent);
  }

  /** Returns to the build-time default accent. */
  reset(): void {
    const style = this.document.documentElement.style;
    style.removeProperty('--accent-bg-color');
    style.removeProperty('--accent-fg-color');
    this.accent.set(null);
  }
}
