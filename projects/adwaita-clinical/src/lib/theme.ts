// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-style-manager.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import { setRootAttribute } from './root-attribute';

/** `system` follows the OS (`prefers-color-scheme`); the others pin it. */
export type ColorScheme = 'system' | 'light' | 'dark';
/** `system` follows the OS (`prefers-contrast`); the others pin it. */
export type Contrast = 'system' | 'normal' | 'more';

/**
 * Colour scheme and contrast, like AdwStyleManager. The default follows the
 * OS; an app (or a user setting) can pin either. Pinning sets
 * `data-ac-color-scheme` / `data-ac-contrast` on `<html>`, which the
 * generated colour tokens and the `dark` / `high-contrast` mixins read.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = inject(BreakpointObserver);

  /** The requested colour scheme. */
  readonly colorScheme = signal<ColorScheme>('system');
  /** The requested contrast. */
  readonly contrast = signal<Contrast>('system');

  // CDK's BreakpointObserver is SSR-safe: it reports no match on the server.
  private readonly systemDark = toSignal(
    this.media.observe('(prefers-color-scheme: dark)').pipe(map((s) => s.matches)),
    { initialValue: false },
  );
  private readonly systemHighContrast = toSignal(
    this.media.observe('(prefers-contrast: more)').pipe(map((s) => s.matches)),
    { initialValue: false },
  );

  /** Whether the dark scheme is in effect (AdwStyleManager:dark). */
  readonly dark = computed(() =>
    this.colorScheme() === 'system' ? this.systemDark() : this.colorScheme() === 'dark',
  );
  /** Whether high contrast is in effect (AdwStyleManager:high-contrast). */
  readonly highContrast = computed(() =>
    this.contrast() === 'system' ? this.systemHighContrast() : this.contrast() === 'more',
  );

  constructor() {
    effect(() => {
      const scheme = this.colorScheme();
      setRootAttribute(this.document, 'data-ac-color-scheme', scheme === 'system' ? null : scheme);
    });
    effect(() => {
      const contrast = this.contrast();
      setRootAttribute(this.document, 'data-ac-contrast', contrast === 'system' ? null : contrast);
    });
  }

  setColorScheme(scheme: ColorScheme): void {
    this.colorScheme.set(scheme);
  }

  setContrast(contrast: Contrast): void {
    this.contrast.set(contrast);
  }
}
