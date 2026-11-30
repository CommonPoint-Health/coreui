// SPDX-License-Identifier: LGPL-3.0-or-later
import { HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiSpinButtonHarness } from 'commonpoint-health-coreui/spin-button/testing';
import { CpuiSwitchHarness } from 'commonpoint-health-coreui/switch/testing';
import { CpuiActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';
import { CpuiRowHarnessBase, ListBoxRowHarnessFilters, rowPredicate } from './row-harness';

export interface TitledRowHarnessFilters extends ListBoxRowHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-button-row`. */
export class CpuiButtonRowHarness extends CpuiRowHarnessBase {
  static hostSelector = '.cpui-button-row';

  private readonly titleEl = this.locatorForOptional('.content > .title');

  static with(options: TitledRowHarnessFilters = {}): HarnessPredicate<CpuiButtonRowHarness> {
    return rowPredicate(CpuiButtonRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  /** `suggested`, `destructive` or `default`. */
  async getVariant(): Promise<'default' | 'suggested' | 'destructive'> {
    const host = await this.host();
    if (await host.hasClass('suggested-action')) return 'suggested';
    if (await host.hasClass('destructive-action')) return 'destructive';
    return 'default';
  }
}

/** Harness for `cpui-switch-row`. */
export class CpuiSwitchRowHarness extends CpuiActionRowHarness {
  static override hostSelector = '.cpui-switch-row';

  private readonly switchEl = this.locatorFor(CpuiSwitchHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<CpuiSwitchRowHarness> {
    return new HarnessPredicate(CpuiSwitchRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The row's switch. */
  async getSwitch(): Promise<CpuiSwitchHarness> {
    return this.switchEl();
  }

  async isActive(): Promise<boolean> {
    return (await this.switchEl()).isActive();
  }

  /** Toggles the switch with a click on the row's title. */
  async toggle(): Promise<void> {
    return (await this.locatorFor('.header > .title')()).click();
  }
}

/** Harness for `cpui-spin-row`. */
export class CpuiSpinRowHarness extends CpuiActionRowHarness {
  static override hostSelector = '.cpui-spin-row';

  private readonly spin = this.locatorFor(CpuiSpinButtonHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<CpuiSpinRowHarness> {
    return new HarnessPredicate(CpuiSpinRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The row's spin button. */
  async getSpinButton(): Promise<CpuiSpinButtonHarness> {
    return this.spin();
  }

  async getValue(): Promise<number | null> {
    return (await this.spin()).getValue();
  }

  /** Whether the value cannot be changed. */
  async isReadonly(): Promise<boolean> {
    return (await this.spin()).isReadonly();
  }

  /** Whether the row draws its focus ring (`.focused`). */
  async isFocusedRow(): Promise<boolean> {
    return (await this.host()).hasClass('focused');
  }
}

/** Harness for `cpui-entry-row` and `cpui-password-entry-row`. */
export class CpuiEntryRowHarness extends CpuiRowHarnessBase {
  static hostSelector = '.cpui-entry-row';

  private readonly field = this.locatorFor('input.text');
  private readonly titleEl = this.locatorFor('label.title');
  private readonly applyButton = this.locatorForOptional('.apply-button');
  private readonly peekButton = this.locatorForOptional('.cpui-entry-row-peek');
  private readonly indicator = this.locatorForOptional('.indicator');

  static with(options: TitledRowHarnessFilters = {}): HarnessPredicate<CpuiEntryRowHarness> {
    return rowPredicate(CpuiEntryRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await this.titleEl()).text();
  }

  /** The text in the field (not the title). */
  override async getText(): Promise<string> {
    return (await this.field()).getProperty<string>('value');
  }

  /** Replaces the text by typing. */
  async setText(text: string): Promise<void> {
    const field = await this.field();
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** The text field's type (`password` while a password is hidden). */
  async getType(): Promise<string> {
    return (await this.field()).getProperty<string>('type');
  }

  /** Whether the title sits large in the empty field. */
  async isEmpty(): Promise<boolean> {
    return (await this.locatorFor('.editable-area')()).hasClass('empty');
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.field()).getAttribute('aria-invalid')) === 'true';
  }

  /** Whether the text cannot be changed (`readonly`, or `editable` off). */
  async isReadonly(): Promise<boolean> {
    return (await this.field()).getProperty<boolean>('readOnly');
  }

  async hasApplyButton(): Promise<boolean> {
    return (await this.applyButton()) !== null;
  }

  async clickApply(): Promise<void> {
    const button = await this.applyButton();
    if (!button) throw Error('The entry row shows no apply button.');
    return button.click();
  }

  /** Presses Enter in the text field. */
  async pressEnter(): Promise<void> {
    return (await this.field()).sendKeys(TestKey.ENTER);
  }

  /** Password rows: shows or hides the text. */
  async togglePeek(): Promise<void> {
    const button = await this.peekButton();
    if (!button) throw Error('Not a password entry row.');
    return button.click();
  }

  /** Password rows: whether the Caps Lock indicator shows. */
  async hasIndicator(): Promise<boolean> {
    return (await this.indicator()) !== null;
  }

  override async focus(): Promise<void> {
    return (await this.field()).focus();
  }

  override async isFocused(): Promise<boolean> {
    return (await this.field()).isFocused();
  }

  async blur(): Promise<void> {
    return (await this.field()).blur();
  }
}

/** Harness for `cpui-expander-row`. */
export class CpuiExpanderRowHarness extends CpuiActionRowHarness {
  static override hostSelector = '.cpui-expander-row';

  private readonly toggleButton = this.locatorFor('.header.cpui-row > .cpui-row-activator');
  private readonly enableSwitch = this.locatorForOptional(CpuiSwitchHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<CpuiExpanderRowHarness> {
    return new HarnessPredicate(CpuiExpanderRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async isExpanded(): Promise<boolean> {
    return (await (await this.toggleButton()).getAttribute('aria-expanded')) === 'true';
  }

  /** Expands or collapses the row with a click on its header. */
  async toggle(): Promise<void> {
    return (await this.toggleButton()).click();
  }

  /** The header's disclosure button can be used (expansion enabled, row enabled). */
  async canToggle(): Promise<boolean> {
    return !(await (await this.toggleButton()).getProperty<boolean>('disabled'));
  }

  /** The enable switch (`showEnableSwitch`), or null. */
  async getEnableSwitch(): Promise<CpuiSwitchHarness | null> {
    return this.enableSwitch();
  }

  /** Action rows nested in the expander row. */
  async getNestedRows(filters: ActionRowHarnessFilters = {}): Promise<CpuiActionRowHarness[]> {
    return this.locatorForAll(CpuiActionRowHarness.with({ ...filters, ancestor: '.nested' }))();
  }
}
