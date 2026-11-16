// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';
import { AdwListHeaderHarness, ListHeaderHarnessFilters } from './link-row-harness';
import { AdwListBoxRowHarness, ListBoxRowHarnessFilters } from './row-harness';

export interface ListBoxHarnessFilters extends BaseHarnessFilters {
  /** Boxed lists only (`adw-boxed-list`), or plain lists only. */
  boxed?: boolean;
}

/** Harness for `adw-list-box` and `adw-boxed-list`. */
export class AdwListBoxHarness extends ComponentHarness {
  static hostSelector = '.adw-list';

  static with(options: ListBoxHarnessFilters = {}): HarnessPredicate<AdwListBoxHarness> {
    return new HarnessPredicate(AdwListBoxHarness, options).addOption(
      'boxed',
      options.boxed,
      async (h, boxed) => (await h.isBoxed()) === boxed,
    );
  }

  async isBoxed(): Promise<boolean> {
    const host = await this.host();
    return (await host.hasClass('boxed-list')) || (await host.hasClass('boxed-list-separate'));
  }

  /** `list` (selection mode none) or `listbox`. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isMultiselectable(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-multiselectable')) === 'true';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  /** Rows of any type, in order. */
  async getRows(filters: ListBoxRowHarnessFilters = {}): Promise<AdwListBoxRowHarness[]> {
    return this.locatorForAll(AdwListBoxRowHarness.with(filters))();
  }

  /** Action rows, in order. */
  async getActionRows(filters: ActionRowHarnessFilters = {}): Promise<AdwActionRowHarness[]> {
    return this.locatorForAll(AdwActionRowHarness.with(filters))();
  }

  /** Section headers (`adw-list-header`), in order. */
  async getHeaders(filters: ListHeaderHarnessFilters = {}): Promise<AdwListHeaderHarness[]> {
    return this.locatorForAll(AdwListHeaderHarness.with(filters))();
  }

  /** Text of the selected rows. */
  async getSelectedRowTexts(): Promise<string[]> {
    const rows = await this.getRows({ selected: true });
    return Promise.all(rows.map((r) => r.getText()));
  }
}
