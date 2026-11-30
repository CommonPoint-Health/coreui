// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';
import { CpuiListHeaderHarness, ListHeaderHarnessFilters } from './link-row-harness';
import { CpuiListBoxRowHarness, ListBoxRowHarnessFilters } from './row-harness';

export interface ListBoxHarnessFilters extends BaseHarnessFilters {
  /** Boxed lists only (`cpui-boxed-list`), or plain lists only. */
  boxed?: boolean;
}

/** Harness for `cpui-list-box` and `cpui-boxed-list`. */
export class CpuiListBoxHarness extends ComponentHarness {
  static hostSelector = '.cpui-list';

  static with(options: ListBoxHarnessFilters = {}): HarnessPredicate<CpuiListBoxHarness> {
    return new HarnessPredicate(CpuiListBoxHarness, options).addOption(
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
  async getRows(filters: ListBoxRowHarnessFilters = {}): Promise<CpuiListBoxRowHarness[]> {
    return this.locatorForAll(CpuiListBoxRowHarness.with(filters))();
  }

  /** Action rows, in order. */
  async getActionRows(filters: ActionRowHarnessFilters = {}): Promise<CpuiActionRowHarness[]> {
    return this.locatorForAll(CpuiActionRowHarness.with(filters))();
  }

  /** Section headers (`cpui-list-header`), in order. */
  async getHeaders(filters: ListHeaderHarnessFilters = {}): Promise<CpuiListHeaderHarness[]> {
    return this.locatorForAll(CpuiListHeaderHarness.with(filters))();
  }

  /** Text of the selected rows. */
  async getSelectedRowTexts(): Promise<string[]> {
    const rows = await this.getRows({ selected: true });
    return Promise.all(rows.map((r) => r.getText()));
  }
}
