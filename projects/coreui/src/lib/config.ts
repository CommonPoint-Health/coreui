// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  EnvironmentProviders,
  Provider,
  Type,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { ACCENT_CONFIG, AccentConfig, AccentService } from './accent';
import { DensityService } from './density';
import { FontService } from './font';
import { ACCENT_STORAGE, DENSITY_STORAGE, FONT_STORAGE, PreferenceStorage, THEME_STORAGE } from './preference-storage';
import { ColorScheme, Contrast, ThemeService } from './theme';

export interface CommonPointHealthCoreUIConfig {
  theme?: {
    /**
     * The app's colour scheme (default `system`: follow the OS). A choice the
     * user saved (ThemeService.setColorScheme) takes precedence.
     */
    colorScheme?: ColorScheme;
    /** The app's contrast (default: follow the OS). A saved user choice takes precedence. */
    contrast?: Contrast;
    /** Where the colour scheme and contrast preferences are saved (default: localStorage). */
    storage?: Type<PreferenceStorage>;
  };
  accent?: AccentConfig & {
    /**
     * Accent applied at startup (preset name, `'system'` or colour); default:
     * the Sass `$accent`. A saved user choice takes precedence.
     */
    initial?: string;
    /** Where the accent preference is saved (default: localStorage). */
    storage?: Type<PreferenceStorage>;
  };
  density?: {
    /** Where the density preference is saved (default: localStorage). */
    storage?: Type<PreferenceStorage>;
  };
  font?: {
    /** Where the font preference is saved (default: localStorage). */
    storage?: Type<PreferenceStorage>;
  };
}

/**
 * App-wide setup: the app's colour scheme, contrast and accent, and restoring
 * the user's saved colour scheme, contrast, accent, density and font before
 * the first render.
 *
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideCommonPointHealthCoreUI({ density: { storage: ProfileStorage } })],
 * });
 * ```
 */
export function provideCommonPointHealthCoreUI(config: CommonPointHealthCoreUIConfig = {}): EnvironmentProviders {
  const providers: Provider[] = [];
  if (config.accent) {
    providers.push({ provide: ACCENT_CONFIG, useValue: config.accent });
  }
  if (config.theme?.storage) {
    providers.push({ provide: THEME_STORAGE, useClass: config.theme.storage });
  }
  if (config.accent?.storage) {
    providers.push({ provide: ACCENT_STORAGE, useClass: config.accent.storage });
  }
  if (config.density?.storage) {
    providers.push({ provide: DENSITY_STORAGE, useClass: config.density.storage });
  }
  if (config.font?.storage) {
    providers.push({ provide: FONT_STORAGE, useClass: config.font.storage });
  }

  return makeEnvironmentProviders([
    providers,
    provideAppInitializer(async () => {
      const theme = inject(ThemeService);
      const accent = inject(AccentService);
      const density = inject(DensityService);
      const font = inject(FontService);
      // The app's defaults first (not saved), then the user's saved choices over them.
      if (config.theme?.colorScheme) theme.colorScheme.set(config.theme.colorScheme);
      if (config.theme?.contrast) theme.contrast.set(config.theme.contrast);
      const [accentRestored] = await Promise.all([accent.restore(), theme.restore(), density.restore(), font.restore()]);
      if (!accentRestored && config.accent?.initial) void accent.setAccent(config.accent.initial, { persist: false });
    }),
  ]);
}
