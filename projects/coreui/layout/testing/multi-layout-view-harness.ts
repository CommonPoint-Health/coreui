// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-multi-layout-view`. */
export class CpuiMultiLayoutViewHarness extends ComponentHarness {
  static hostSelector = '.cpui-multi-layout-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiMultiLayoutViewHarness> {
    return new HarnessPredicate(CpuiMultiLayoutViewHarness, options);
  }

  /** The current layout's name. */
  async getLayoutName(): Promise<string | null> {
    return (await this.host()).getAttribute('data-cpui-layout');
  }

  /** The slot ids in the current layout, in document order. */
  async getSlotIds(): Promise<string[]> {
    const slots = await this.locatorForAll('.cpui-layout-slot')();
    return Promise.all(slots.map(async (s) => (await s.getAttribute('data-cpui-slot')) ?? ''));
  }

  /** The text of the slot with `id` (null when the layout has no such slot). */
  async getSlotText(id: string): Promise<string | null> {
    const slot = await this.locatorForOptional(`.cpui-layout-slot[data-cpui-slot="${id}"]`)();
    return slot ? slot.text() : null;
  }
}
