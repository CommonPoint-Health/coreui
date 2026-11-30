// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { DENSITY_STORAGE } from './preference-storage';
import { setRootAttribute } from './root-attribute';

/**
 * The named stops on the density scale (decision 0069): `regular` is
 * Adwaita's own density, `dense` is for data-heavy screens, `compact` is halfway.
 */
export type Density = 'regular' | 'compact' | 'dense';

/** Each named stop's level on the 0–100 scale. */
export const DENSITY_LEVELS: Readonly<Record<Density, number>> = { regular: 0, compact: 50, dense: 100 };

const clampLevel = (level: number) => Math.round(Math.min(100, Math.max(0, level)));

/** The named stop nearest to a level (ties go to the less dense one). */
export function nearestDensity(level: number): Density {
  let best: Density = 'regular';
  for (const [name, at] of Object.entries(DENSITY_LEVELS) as [Density, number][]) {
    if (Math.abs(at - level) < Math.abs(DENSITY_LEVELS[best] - level)) best = name;
  }
  return best;
}

/**
 * The user's density: a level from 0 (regular) to 100 (dense). Sets the
 * `--cpui-density-level` property (0–1) and `data-cpui-density` (the nearest named
 * stop) on `<html>`, and saves the choice through DENSITY_STORAGE (localStorage
 * by default). A region can override it with its own `data-cpui-density` attribute.
 */
@Injectable({ providedIn: 'root' })
export class DensityService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(DENSITY_STORAGE);

  /** The level, 0 (regular) to 100 (dense). */
  readonly level = signal(0);
  /** The named stop nearest to the level. */
  readonly density = computed(() => nearestDensity(this.level()));

  constructor() {
    effect(() => {
      const level = this.level();
      setRootAttribute(this.document, 'data-cpui-density', nearestDensity(level));
      // The exact level; [data-cpui-density] alone would only give the named stop.
      this.document.documentElement.style.setProperty('--cpui-density-level', String(level / 100));
    });
  }

  /** Sets and saves the density: a named stop or a level from 0 to 100. */
  async setDensity(density: Density | number): Promise<void> {
    const level = typeof density === 'number' ? clampLevel(density) : DENSITY_LEVELS[density];
    this.level.set(level);
    // A named stop is saved by name, any other level as its number.
    const name = (Object.keys(DENSITY_LEVELS) as Density[]).find((d) => DENSITY_LEVELS[d] === level);
    await this.storage.set('density', name ?? String(level));
  }

  /** Loads the saved density, if any (called by provideCommonPointHealthCoreUI at startup). */
  async restore(): Promise<void> {
    const saved = await this.storage.get('density');
    if (!saved) return;
    if (Object.hasOwn(DENSITY_LEVELS, saved)) {
      this.level.set(DENSITY_LEVELS[saved as Density]);
      return;
    }
    const level = Number(saved);
    if (saved.trim() !== '' && Number.isFinite(level)) this.level.set(clampLevel(level));
  }
}
