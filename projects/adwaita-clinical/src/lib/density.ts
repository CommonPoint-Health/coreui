// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { DENSITY_STORAGE } from './preference-storage';
import { setRootAttribute } from './root-attribute';

/** `regular` is Adwaita's own density; `compact` is for data-heavy screens. */
export type Density = 'regular' | 'compact';
const DENSITIES: readonly Density[] = ['regular', 'compact'];

/**
 * The user's density. Sets `data-ac-density` on `<html>` and saves the choice
 * through DENSITY_STORAGE (localStorage by default). A region can override it
 * with its own `data-ac-density` attribute.
 */
@Injectable({ providedIn: 'root' })
export class DensityService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(DENSITY_STORAGE);

  readonly density = signal<Density>('regular');

  constructor() {
    effect(() => setRootAttribute(this.document, 'data-ac-density', this.density()));
  }

  /** Sets and saves the density. */
  async setDensity(density: Density): Promise<void> {
    this.density.set(density);
    await this.storage.set('density', density);
  }

  /** Loads the saved density, if any (called by provideAdwaitaClinical at startup). */
  async restore(): Promise<void> {
    const saved = await this.storage.get('density');
    if (saved && (DENSITIES as readonly string[]).includes(saved)) this.density.set(saved as Density);
  }
}
