// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface EditableLabelHarnessFilters extends BaseHarnessFilters {
  /** The text shown (not the text being edited). */
  text?: string | RegExp;
}

/** Harness for `cpui-editable-label`. */
export class CpuiEditableLabelHarness extends ComponentHarness {
  static hostSelector = '.cpui-editable-label';

  private readonly field = this.locatorForOptional('input.text');
  private readonly label = this.locatorForOptional('.label');

  static with(options: EditableLabelHarnessFilters = {}): HarnessPredicate<CpuiEditableLabelHarness> {
    return new HarnessPredicate(CpuiEditableLabelHarness, options).addOption('text', options.text, (h, t) =>
      HarnessPredicate.stringMatches(h.getText(), t),
    );
  }

  /** The text shown while not editing. */
  async getText(): Promise<string> {
    return (await (await this.label())?.text()) ?? '';
  }

  async isEditing(): Promise<boolean> {
    return (await this.host()).hasClass('editing');
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  /** Whether the text cannot be edited (`aria-readonly`). */
  async isReadonly(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-readonly')) === 'true';
  }

  /** The accessible name of the label (`label: text`). */
  async getAccessibleName(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** Starts editing with a click. */
  async startEditing(): Promise<void> {
    if (!(await this.isEditing())) await (await this.host()).click();
  }

  /** Starts editing with Enter from the keyboard. */
  async startEditingWithKeyboard(): Promise<void> {
    const host = await this.host();
    await host.focus();
    await host.sendKeys(TestKey.ENTER);
  }

  /** Replaces the text being edited (starts editing first). */
  async setText(text: string): Promise<void> {
    await this.startEditing();
    const field = await this.field();
    if (!field) throw new Error('CpuiEditableLabelHarness: the label is not editable');
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** Keeps the edit (Enter). */
  async commit(): Promise<void> {
    await (await this.field())?.sendKeys(TestKey.ENTER);
  }

  /** Discards the edit (Escape). */
  async cancel(): Promise<void> {
    await (await this.field())?.sendKeys(TestKey.ESCAPE);
  }
}
