// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiListBoxRowHarness, ListBoxRowHarnessFilters } from 'commonpoint-health-coreui/list/testing';

/** Harness for `cpui-flow-box-child` (a list row underneath). */
export class CpuiFlowBoxChildHarness extends CpuiListBoxRowHarness {
  static override hostSelector = '.cpui-flow-box-child';

  static override with(options: ListBoxRowHarnessFilters = {}): HarnessPredicate<CpuiFlowBoxChildHarness> {
    return new HarnessPredicate(CpuiFlowBoxChildHarness, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }
}

/** Harness for `cpui-flow-box`. */
export class CpuiFlowBoxHarness extends ComponentHarness {
  static hostSelector = '.cpui-flow-box';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiFlowBoxHarness> {
    return new HarnessPredicate(CpuiFlowBoxHarness, options);
  }

  /** `list` (selection mode none) or `listbox`. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isHomogeneous(): Promise<boolean> {
    return (await this.host()).hasClass('homogeneous');
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async getChildren(filters: ListBoxRowHarnessFilters = {}): Promise<CpuiFlowBoxChildHarness[]> {
    return this.locatorForAll(CpuiFlowBoxChildHarness.with(filters))();
  }

  /** Text of the selected children. */
  async getSelectedTexts(): Promise<string[]> {
    const children = await this.getChildren({ selected: true });
    return Promise.all(children.map((c) => c.getText()));
  }
}
