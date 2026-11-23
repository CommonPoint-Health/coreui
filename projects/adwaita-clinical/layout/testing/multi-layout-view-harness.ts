// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `adw-multi-layout-view`. */
export class AdwMultiLayoutViewHarness extends ComponentHarness {
  static hostSelector = '.adw-multi-layout-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwMultiLayoutViewHarness> {
    return new HarnessPredicate(AdwMultiLayoutViewHarness, options);
  }

  /** The current layout's name. */
  async getLayoutName(): Promise<string | null> {
    return (await this.host()).getAttribute('data-ac-layout');
  }

  /** The slot ids in the current layout, in document order. */
  async getSlotIds(): Promise<string[]> {
    const slots = await this.locatorForAll('.adw-layout-slot')();
    return Promise.all(slots.map(async (s) => (await s.getAttribute('data-ac-slot')) ?? ''));
  }

  /** The text of the slot with `id` (null when the layout has no such slot). */
  async getSlotText(id: string): Promise<string | null> {
    const slot = await this.locatorForOptional(`.adw-layout-slot[data-ac-slot="${id}"]`)();
    return slot ? slot.text() : null;
  }
}
