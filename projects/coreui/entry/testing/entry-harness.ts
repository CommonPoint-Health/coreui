// SPDX-License-Identifier: LGPL-3.0-or-later
import { __readStatus, type StatusVariant } from 'commonpoint-health-coreui';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface EntryHarnessFilters extends BaseHarnessFilters {
  /** Current value. */
  value?: string | RegExp;
  /** `placeholder` attribute. */
  placeholder?: string | RegExp;
}

/** Harness for `input[cpui-entry]` and `textarea[cpui-text-area]`. */
export class CpuiEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-entry, .cpui-text-area';

  static with(options: EntryHarnessFilters = {}): HarnessPredicate<CpuiEntryHarness> {
    return new HarnessPredicate(CpuiEntryHarness, options)
      .addOption('value', options.value, (h, value) => HarnessPredicate.stringMatches(h.getValue(), value))
      .addOption('placeholder', options.placeholder, (h, p) => HarnessPredicate.stringMatches(h.getPlaceholder(), p));
  }

  async getValue(): Promise<string> {
    return (await this.host()).getProperty<string>('value');
  }

  /** Replaces the value as a user would (clears, types, fires input and change). */
  async setValue(value: string): Promise<void> {
    const host = await this.host();
    await host.clear();
    if (value) await host.sendKeys(value);
    await host.dispatchEvent('change');
  }

  async getPlaceholder(): Promise<string | null> {
    return (await this.host()).getAttribute('placeholder');
  }

  async getType(): Promise<string | null> {
    return (await this.host()).getProperty<string | null>('type');
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('disabled');
  }

  /** Whether `aria-invalid="true"` (and the `.error` style) is set. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  /** Text area only: no fill of its own (`.inline`). */
  async isInline(): Promise<boolean> {
    return (await this.host()).hasClass('inline');
  }

  async isFlat(): Promise<boolean> {
    return (await this.host()).hasClass('flat');
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /** Presses Escape in the entry. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  /** The status colour shown (decision 0068; `error` also while invalid), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    return __readStatus(await this.host());
  }
}

/** Harness for `cpui-entry-wrapper` (an entry with icons or a progress bar). */
export class CpuiEntryWrapperHarness extends ComponentHarness {
  static hostSelector = 'cpui-entry-wrapper';

  private readonly progressBar = this.locatorForOptional('.cpui-entry-progress');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiEntryWrapperHarness> {
    return new HarnessPredicate(CpuiEntryWrapperHarness, options);
  }

  async getEntry(): Promise<CpuiEntryHarness> {
    return this.locatorFor(CpuiEntryHarness)();
  }

  /** The progress in percent, or null while no bar shows. */
  async getProgress(): Promise<number | null> {
    const bar = await this.progressBar();
    return bar ? Number(await bar.getAttribute('aria-valuenow')) : null;
  }

  /** The progress bar's accessible name, or null while no bar shows. */
  async getProgressLabel(): Promise<string | null> {
    return (await (await this.progressBar())?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the box outside the text, which focuses the text. */
  async clickBox(): Promise<void> {
    return (await this.host()).click(0, 0);
  }
}

/** Harness for `cpui-password-entry`. */
export class CpuiPasswordEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-entry-wrapper.password';

  private readonly peekButton = this.locatorForOptional('.cpui-entry-peek');
  private readonly capsLock = this.locatorForOptional('.caps-lock-indicator');

  async getEntry(): Promise<CpuiEntryHarness> {
    return this.locatorFor(CpuiEntryHarness)();
  }

  /** Whether the text is shown (the peek button is pressed). */
  async isPeeking(): Promise<boolean> {
    return (await (await this.peekButton())?.getAttribute('aria-pressed')) === 'true';
  }

  async hasPeekButton(): Promise<boolean> {
    return (await this.peekButton()) !== null;
  }

  /** Clicks the peek button. */
  async togglePeek(): Promise<void> {
    const button = await this.peekButton();
    if (!button) throw new Error('This password entry has no peek button.');
    return button.click();
  }

  async isCapsLockShown(): Promise<boolean> {
    return (await this.capsLock()) !== null;
  }
}

/** Harness for `cpui-search-entry`. */
export class CpuiSearchEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-entry-wrapper.search';

  private readonly clearButton = this.locatorForOptional('.cpui-entry-clear');

  async getEntry(): Promise<CpuiEntryHarness> {
    return this.locatorFor(CpuiEntryHarness)();
  }

  async hasClearButton(): Promise<boolean> {
    return (await this.clearButton()) !== null;
  }

  /** Clicks the clear button. */
  async clear(): Promise<void> {
    const button = await this.clearButton();
    if (!button) throw new Error('The search entry is empty: there is no clear button.');
    return button.click();
  }

  /** Presses Ctrl+G (⌘G on Apple systems) in the entry: `nextMatch`. */
  async nextMatch(): Promise<void> {
    return this.pressFindKey(false);
  }

  /** Presses Shift+Ctrl+G (Shift+⌘G on Apple systems) in the entry: `previousMatch`. */
  async previousMatch(): Promise<void> {
    return this.pressFindKey(true);
  }

  private async pressFindKey(shift: boolean): Promise<void> {
    const apple = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '');
    const input = await this.locatorFor('input, textarea')();
    await input.focus();
    return input.sendKeys({ control: !apple, meta: apple, shift }, 'g');
  }
}
