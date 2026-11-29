// SPDX-License-Identifier: LGPL-3.0-or-later
import { HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { AdwSpinButtonHarness } from 'adwaita-clinical/spin-button/testing';
import { AdwSwitchHarness } from 'adwaita-clinical/switch/testing';
import { AdwActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';
import { AdwRowHarnessBase, ListBoxRowHarnessFilters, rowPredicate } from './row-harness';

export interface TitledRowHarnessFilters extends ListBoxRowHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `adw-button-row`. */
export class AdwButtonRowHarness extends AdwRowHarnessBase {
  static hostSelector = '.adw-button-row';

  private readonly titleEl = this.locatorForOptional('.content > .title');

  static with(options: TitledRowHarnessFilters = {}): HarnessPredicate<AdwButtonRowHarness> {
    return rowPredicate(AdwButtonRowHarness, options).addOption('title', options.title, (h, title) =>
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

/** Harness for `adw-switch-row`. */
export class AdwSwitchRowHarness extends AdwActionRowHarness {
  static override hostSelector = '.adw-switch-row';

  private readonly switchEl = this.locatorFor(AdwSwitchHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<AdwSwitchRowHarness> {
    return new HarnessPredicate(AdwSwitchRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The row's switch. */
  async getSwitch(): Promise<AdwSwitchHarness> {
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

/** Harness for `adw-spin-row`. */
export class AdwSpinRowHarness extends AdwActionRowHarness {
  static override hostSelector = '.adw-spin-row';

  private readonly spin = this.locatorFor(AdwSpinButtonHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<AdwSpinRowHarness> {
    return new HarnessPredicate(AdwSpinRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The row's spin button. */
  async getSpinButton(): Promise<AdwSpinButtonHarness> {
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

/** Harness for `adw-entry-row` and `adw-password-entry-row`. */
export class AdwEntryRowHarness extends AdwRowHarnessBase {
  static hostSelector = '.adw-entry-row';

  private readonly field = this.locatorFor('input.text');
  private readonly titleEl = this.locatorFor('label.title');
  private readonly applyButton = this.locatorForOptional('.apply-button');
  private readonly peekButton = this.locatorForOptional('.adw-entry-row-peek');
  private readonly indicator = this.locatorForOptional('.indicator');

  static with(options: TitledRowHarnessFilters = {}): HarnessPredicate<AdwEntryRowHarness> {
    return rowPredicate(AdwEntryRowHarness, options).addOption('title', options.title, (h, title) =>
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

/** Harness for `adw-expander-row`. */
export class AdwExpanderRowHarness extends AdwActionRowHarness {
  static override hostSelector = '.adw-expander-row';

  private readonly toggleButton = this.locatorFor('.header.adw-row > .adw-row-activator');
  private readonly enableSwitch = this.locatorForOptional(AdwSwitchHarness);

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<AdwExpanderRowHarness> {
    return new HarnessPredicate(AdwExpanderRowHarness, options).addOption('title', options.title, (h, title) =>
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
  async getEnableSwitch(): Promise<AdwSwitchHarness | null> {
    return this.enableSwitch();
  }

  /** Action rows nested in the expander row. */
  async getNestedRows(filters: ActionRowHarnessFilters = {}): Promise<AdwActionRowHarness[]> {
    return this.locatorForAll(AdwActionRowHarness.with({ ...filters, ancestor: '.nested' }))();
  }
}
