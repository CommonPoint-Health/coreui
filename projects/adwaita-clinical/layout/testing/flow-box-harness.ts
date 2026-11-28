// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwListBoxRowHarness, ListBoxRowHarnessFilters } from 'adwaita-clinical/list/testing';

/** Harness for `adw-flow-box-child` (a list row underneath). */
export class AdwFlowBoxChildHarness extends AdwListBoxRowHarness {
  static override hostSelector = '.adw-flow-box-child';

  static override with(options: ListBoxRowHarnessFilters = {}): HarnessPredicate<AdwFlowBoxChildHarness> {
    return new HarnessPredicate(AdwFlowBoxChildHarness, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }
}

/** Harness for `adw-flow-box`. */
export class AdwFlowBoxHarness extends ComponentHarness {
  static hostSelector = '.adw-flow-box';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwFlowBoxHarness> {
    return new HarnessPredicate(AdwFlowBoxHarness, options);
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

  async getChildren(filters: ListBoxRowHarnessFilters = {}): Promise<AdwFlowBoxChildHarness[]> {
    return this.locatorForAll(AdwFlowBoxChildHarness.with(filters))();
  }

  /** Text of the selected children. */
  async getSelectedTexts(): Promise<string[]> {
    const children = await this.getChildren({ selected: true });
    return Promise.all(children.map((c) => c.getText()));
  }
}
