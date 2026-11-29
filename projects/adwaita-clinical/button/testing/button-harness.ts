// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  BaseHarnessFilters,
  ComponentHarness,
  ComponentHarnessConstructor,
  HarnessPredicate,
} from '@angular/cdk/testing';

export interface ButtonHarnessFilters extends BaseHarnessFilters {
  /** Text content of the button. */
  text?: string | RegExp;
  /** `default`, `suggested` or `destructive`. */
  variant?: 'default' | 'suggested' | 'destructive';
  disabled?: boolean;
}

export interface ToggleButtonHarnessFilters extends ButtonHarnessFilters {
  active?: boolean;
}

export interface ButtonContentHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
  icon?: string | RegExp;
}

/** Shared queries for `[adw-button]` and `[adw-toggle-button]`. */
abstract class AdwButtonHarnessBase extends ComponentHarness {
  protected static predicate<T extends AdwButtonHarnessBase>(
    type: ComponentHarnessConstructor<T>,
    options: ButtonHarnessFilters,
  ): HarnessPredicate<T> {
    return new HarnessPredicate(type, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('variant', options.variant, async (h, variant) => (await h.getVariant()) === variant)
      .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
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

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  /** Whether the button is disabled (`disabled`, or `aria-disabled` on a link). */
  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    const [native, aria] = await Promise.all([host.getProperty<boolean>('disabled'), host.getAttribute('aria-disabled')]);
    return native === true || aria === 'true';
  }

  async getVariant(): Promise<'default' | 'suggested' | 'destructive'> {
    const host = await this.host();
    if (await host.hasClass('suggested-action')) return 'suggested';
    if (await host.hasClass('destructive-action')) return 'destructive';
    return 'default';
  }

  /** Whether a libadwaita style class (`flat`, `pill`, `image-button` …) is set. */
  async hasStyleClass(name: string): Promise<boolean> {
    return (await this.host()).hasClass(name);
  }
}

/** Harness for `button[adw-button]` and `a[adw-button]`. */
export class AdwButtonHarness extends AdwButtonHarnessBase {
  static hostSelector = '.adw-button:not(.toggle)';

  static with(options: ButtonHarnessFilters = {}): HarnessPredicate<AdwButtonHarness> {
    return AdwButtonHarnessBase.predicate(AdwButtonHarness, options);
  }
}

/** Harness for `button[adw-toggle-button]`. */
export class AdwToggleButtonHarness extends AdwButtonHarnessBase {
  static hostSelector = '.adw-button.toggle';

  static with(options: ToggleButtonHarnessFilters = {}): HarnessPredicate<AdwToggleButtonHarness> {
    return AdwButtonHarnessBase.predicate(AdwToggleButtonHarness, options).addOption(
      'active',
      options.active,
      async (h, active) => (await h.isActive()) === active,
    );
  }

  /** Whether the button is pressed (`aria-pressed`). */
  async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-pressed')) === 'true';
  }

  /** Clicks the button. */
  async toggle(): Promise<void> {
    return this.click();
  }

  /** Whether the bound form control shows as invalid (`aria-invalid`). */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }
}

/** Harness for `<adw-button-content>`. */
export class AdwButtonContentHarness extends ComponentHarness {
  static hostSelector = '.adw-button-content';

  private readonly labelEl = this.locatorFor('.adw-button-content-label');
  private readonly iconEl = this.locatorForOptional('.adw-icon');

  static with(options: ButtonContentHarnessFilters = {}): HarnessPredicate<AdwButtonContentHarness> {
    return new HarnessPredicate(AdwButtonContentHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label))
      .addOption('icon', options.icon, (h, icon) => HarnessPredicate.stringMatches(h.getIconName(), icon));
  }

  async getLabel(): Promise<string> {
    return (await this.labelEl()).text();
  }

  /** The icon name, or null without an icon. */
  async getIconName(): Promise<string | null> {
    return (await this.iconEl())?.getAttribute('data-ac-icon') ?? null;
  }

  async canShrink(): Promise<boolean> {
    return (await this.host()).hasClass('can-shrink');
  }
}
