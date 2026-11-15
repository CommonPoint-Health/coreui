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
import { DENSITY_STORAGE, FONT_STORAGE, PreferenceStorage } from './preference-storage';
import { ColorScheme, Contrast, ThemeService } from './theme';

export interface AdwaitaClinicalConfig {
  theme?: {
    /** Pin the colour scheme (default: follow the OS). */
    colorScheme?: ColorScheme;
    /** Pin the contrast (default: follow the OS). */
    contrast?: Contrast;
  };
  accent?: AccentConfig & {
    /** Accent applied at startup (preset name or colour); default: the Sass `$accent`. */
    initial?: string;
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
 * App-wide setup: theme pins, accent, and restoring the user's saved density
 * and font before the first render.
 *
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideAdwaitaClinical({ density: { storage: ProfileStorage } })],
 * });
 * ```
 */
export function provideAdwaitaClinical(config: AdwaitaClinicalConfig = {}): EnvironmentProviders {
  const providers: Provider[] = [];
  if (config.accent) {
    providers.push({ provide: ACCENT_CONFIG, useValue: config.accent });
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
      if (config.theme?.colorScheme) theme.setColorScheme(config.theme.colorScheme);
      if (config.theme?.contrast) theme.setContrast(config.theme.contrast);
      if (config.accent?.initial) inject(AccentService).setAccent(config.accent.initial);
      const density = inject(DensityService);
      const font = inject(FontService);
      await Promise.all([density.restore(), font.restore()]);
    }),
  ]);
}
