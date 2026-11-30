// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT, Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Where a user preference (colour scheme, contrast, accent, density, font) is kept. The default stores it in
 * localStorage; apps can provide their own to sync it with the user's
 * server-side profile. Either method may be async.
 */
export interface PreferenceStorage {
  get(key: string): string | null | Promise<string | null>;
  set(key: string, value: string): void | Promise<void>;
}

/** localStorage, namespaced with `commonpoint-health-coreui.`. No-op outside the browser. */
@Injectable({ providedIn: 'root' })
export class LocalPreferenceStorage implements PreferenceStorage {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private get storage(): Storage | null {
    if (!this.isBrowser) return null;
    try {
      return this.document.defaultView?.localStorage ?? null;
    } catch {
      return null; // storage disabled (privacy mode, sandboxed iframe)
    }
  }

  get(key: string): string | null {
    try {
      return this.storage?.getItem(`commonpoint-health-coreui.${key}`) ?? null;
    } catch {
      return null;
    }
  }

  set(key: string, value: string): void {
    try {
      this.storage?.setItem(`commonpoint-health-coreui.${key}`, value);
    } catch {
      // quota exceeded or storage disabled: the preference lasts for this session only
    }
  }
}

/** Whether a saved value is one of the allowed ones (a stored value may be stale or edited by hand). */
export function isOneOf<T extends string>(allowed: readonly T[], saved: string | null): saved is T {
  return saved !== null && (allowed as readonly string[]).includes(saved);
}

/** Storage for the density preference. Defaults to localStorage. */
export const DENSITY_STORAGE = new InjectionToken<PreferenceStorage>('cpui.density-storage', {
  providedIn: 'root',
  factory: () => inject(LocalPreferenceStorage),
});

/** Storage for the font preference. Defaults to localStorage. */
export const FONT_STORAGE = new InjectionToken<PreferenceStorage>('cpui.font-storage', {
  providedIn: 'root',
  factory: () => inject(LocalPreferenceStorage),
});

/** Storage for the colour scheme and contrast preferences. Defaults to localStorage. */
export const THEME_STORAGE = new InjectionToken<PreferenceStorage>('cpui.theme-storage', {
  providedIn: 'root',
  factory: () => inject(LocalPreferenceStorage),
});

/** Storage for the accent preference. Defaults to localStorage. */
export const ACCENT_STORAGE = new InjectionToken<PreferenceStorage>('cpui.accent-storage', {
  providedIn: 'root',
  factory: () => inject(LocalPreferenceStorage),
});
