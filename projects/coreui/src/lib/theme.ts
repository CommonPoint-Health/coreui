// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-style-manager.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import { THEME_STORAGE, isOneOf } from './preference-storage';
import { setRootAttribute } from './root-attribute';

/**
 * The app's colour scheme (CpuiColorScheme).
 *
 * - `system` (CPUI_COLOR_SCHEME_DEFAULT): the same as `prefer-light`.
 * - `prefer-light`: light unless the system prefers dark.
 * - `prefer-dark`: dark unless the system prefers light.
 * - `light` / `dark` (FORCE_LIGHT / FORCE_DARK): pinned.
 *
 * Browsers report "light" when the OS states no preference, so `prefer-dark`
 * differs from `system` only where `prefers-color-scheme` matches neither
 * value (decision 0019).
 */
export type ColorScheme = 'system' | 'prefer-light' | 'prefer-dark' | 'light' | 'dark';
const COLOR_SCHEMES: readonly ColorScheme[] = ['system', 'prefer-light', 'prefer-dark', 'light', 'dark'];
/** `system` follows the OS (`prefers-contrast`); the others pin it. */
export type Contrast = 'system' | 'normal' | 'more';
const CONTRASTS: readonly Contrast[] = ['system', 'normal', 'more'];
/** What the OS reports through `prefers-color-scheme` (CpuiSystemColorScheme). */
export type SystemColorScheme = 'light' | 'dark' | 'none';

/**
 * Colour scheme and contrast, like CpuiStyleManager. The default follows the
 * OS live (`prefers-color-scheme`, `prefers-contrast`); an app or a user
 * setting can pin either. A pinned value sets `data-cpui-color-scheme` /
 * `data-cpui-contrast` on `<html>`, which the generated colour tokens and the
 * `dark` / `high-contrast` mixins read; the tokens also set `color-scheme` on
 * `:root` to match, so native controls and scrollbars follow.
 *
 * `setColorScheme()` / `setContrast()` save the choice through
 * THEME_STORAGE (localStorage by default); `provideCommonPointHealthCoreUI()`
 * restores it at startup.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = inject(BreakpointObserver);
  private readonly storage = inject(THEME_STORAGE);

  /** The requested colour scheme (CpuiStyleManager:color-scheme). */
  readonly colorScheme = signal<ColorScheme>('system');
  /** The requested contrast. */
  readonly contrast = signal<Contrast>('system');

  // CDK's BreakpointObserver listens to matchMedia change events, so these
  // follow the OS live. It is SSR-safe: on the server nothing matches.
  private readonly prefersDark = toSignal(
    this.media.observe('(prefers-color-scheme: dark)').pipe(map((s) => s.matches)),
    { initialValue: false },
  );
  private readonly prefersLight = toSignal(
    this.media.observe('(prefers-color-scheme: light)').pipe(map((s) => s.matches)),
    { initialValue: false },
  );
  private readonly prefersMoreContrast = toSignal(
    this.media.observe('(prefers-contrast: more)').pipe(map((s) => s.matches)),
    { initialValue: false },
  );

  /** The OS colour scheme (CpuiSettings:color-scheme); `none` when it states neither. */
  readonly systemColorScheme = computed<SystemColorScheme>(() =>
    this.prefersDark() ? 'dark' : this.prefersLight() ? 'light' : 'none',
  );
  /** Whether the OS asks for more contrast (CpuiSettings:high-contrast). */
  readonly systemHighContrast = computed(() => this.prefersMoreContrast());

  /** Whether the dark scheme is in effect (CpuiStyleManager:dark; get_is_dark). */
  readonly dark = computed(() => {
    const system = this.systemColorScheme();
    switch (this.colorScheme()) {
      case 'light':
        return false;
      case 'dark':
        return true;
      case 'prefer-dark':
        return system !== 'light';
      default:
        return system === 'dark';
    }
  });
  /** Whether high contrast is in effect (CpuiStyleManager:high-contrast). */
  readonly highContrast = computed(() =>
    this.contrast() === 'system' ? this.systemHighContrast() : this.contrast() === 'more',
  );

  /**
   * The value of `data-cpui-color-scheme`: the pinned scheme, or `dark` for
   * `prefer-dark` when the OS states no preference (the CSS would otherwise
   * fall back to light). Absent while the CSS can follow the OS itself.
   */
  private readonly schemeAttribute = computed<'light' | 'dark' | null>(() => {
    const scheme = this.colorScheme();
    if (scheme === 'light' || scheme === 'dark') return scheme;
    if (scheme === 'prefer-dark' && this.systemColorScheme() === 'none') return 'dark';
    return null;
  });

  constructor() {
    effect(() => setRootAttribute(this.document, 'data-cpui-color-scheme', this.schemeAttribute()));
    effect(() => {
      const contrast = this.contrast();
      setRootAttribute(this.document, 'data-cpui-contrast', contrast === 'system' ? null : contrast);
    });
  }

  /** Sets and saves the colour scheme. */
  async setColorScheme(scheme: ColorScheme): Promise<void> {
    this.colorScheme.set(scheme);
    await this.storage.set('color-scheme', scheme);
  }

  /** Sets and saves the contrast. */
  async setContrast(contrast: Contrast): Promise<void> {
    this.contrast.set(contrast);
    await this.storage.set('contrast', contrast);
  }

  /** Loads the saved colour scheme and contrast, if any (called by provideCommonPointHealthCoreUI at startup). */
  async restore(): Promise<void> {
    const [scheme, contrast] = await Promise.all([this.storage.get('color-scheme'), this.storage.get('contrast')]);
    if (isOneOf(COLOR_SCHEMES, scheme)) this.colorScheme.set(scheme);
    if (isOneOf(CONTRASTS, contrast)) this.contrast.set(contrast);
  }
}
