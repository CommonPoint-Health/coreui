// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  BaseHarnessFilters,
  ComponentHarness,
  ComponentHarnessConstructor,
  HarnessPredicate,
  TestKey,
} from '@angular/cdk/testing';

export interface ListBoxRowHarnessFilters extends BaseHarnessFilters {
  /** Text content of the row. */
  text?: string | RegExp;
  selected?: boolean;
  disabled?: boolean;
}

/** Behaviour shared by the row harnesses. */
export abstract class CpuiRowHarnessBase extends ComponentHarness {
  private readonly activator = this.locatorForOptional('.cpui-row-activator');

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  /** `listitem` in a plain list, `option` in a selectable one. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  /** Whether the row is selected (`aria-selected`). */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('disabled');
  }

  /** Whether clicking the row does something (`.activatable`). */
  async isActivatable(): Promise<boolean> {
    return (await this.host()).hasClass('activatable');
  }

  /** Whether the row has a stretched activator (button or link). */
  async hasActivator(): Promise<boolean> {
    return (await this.activator()) !== null;
  }

  /** Clicks the row: its activator if it has one, else the row itself. */
  async click(modifiers: { shift?: boolean; control?: boolean; meta?: boolean } = {}): Promise<void> {
    const target = (await this.activator()) ?? (await this.host());
    return target.click(modifiers);
  }

  /** Focuses the row's keyboard stop: the activator, or the option itself. */
  async focus(): Promise<void> {
    return ((await this.activator()) ?? (await this.host())).focus();
  }

  async isFocused(): Promise<boolean> {
    const activator = await this.activator();
    return activator ? activator.isFocused() : (await this.host()).isFocused();
  }

  /** Presses a key on the row's keyboard stop. */
  async press(key: TestKey | string, modifiers: { shift?: boolean; control?: boolean } = {}): Promise<void> {
    const target = (await this.activator()) ?? (await this.host());
    return target.sendKeys(modifiers, key);
  }

  /** A harness for a control inside the row (prefix, suffix or body). */
  async getHarnessInRow<T extends ComponentHarness>(type: ComponentHarnessConstructor<T> | HarnessPredicate<T>): Promise<T> {
    return this.locatorFor(type)();
  }
}

/** Harness for `cpui-list-box-row`. */
export class CpuiListBoxRowHarness extends CpuiRowHarnessBase {
  static hostSelector = '.cpui-row';

  static with(options: ListBoxRowHarnessFilters = {}): HarnessPredicate<CpuiListBoxRowHarness> {
    return rowPredicate(CpuiListBoxRowHarness, options);
  }
}

/** Filters for any row harness. Internal. */
export function rowPredicate<T extends CpuiRowHarnessBase>(
  type: ComponentHarnessConstructor<T>,
  options: ListBoxRowHarnessFilters,
): HarnessPredicate<T> {
  return new HarnessPredicate(type, options)
    .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
    .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected)
    .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
}
