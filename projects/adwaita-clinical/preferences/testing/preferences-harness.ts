// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwActionRowHarness, ActionRowHarnessFilters } from 'adwaita-clinical/list/testing';

export interface PreferencesGroupHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `adw-preferences-group`. */
export class AdwPreferencesGroupHarness extends ComponentHarness {
  static hostSelector = '.adw-preferences-group';

  private readonly titleEl = this.locatorForOptional('.header .title');
  private readonly descriptionEl = this.locatorForOptional('.header .description');
  private readonly list = this.locatorFor('.adw-list');

  static with(options: PreferencesGroupHarnessFilters = {}): HarnessPredicate<AdwPreferencesGroupHarness> {
    return new HarnessPredicate(AdwPreferencesGroupHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  async getDescription(): Promise<string> {
    return (await (await this.descriptionEl())?.text()) ?? '';
  }

  /** Whether each row is its own card (`separateRows`). */
  async hasSeparateRows(): Promise<boolean> {
    return (await this.list()).hasClass('boxed-list-separate');
  }

  /** Action rows in the group (switch, entry … rows included). */
  async getRows(filters: ActionRowHarnessFilters = {}): Promise<AdwActionRowHarness[]> {
    return this.locatorForAll(AdwActionRowHarness.with(filters))();
  }
}

export interface PreferencesPageHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `adw-preferences-page`. */
export class AdwPreferencesPageHarness extends ComponentHarness {
  static hostSelector = '.adw-preferences-page';

  private readonly descriptionEl = this.locatorForOptional('.box > .description');

  static with(options: PreferencesPageHarnessFilters = {}): HarnessPredicate<AdwPreferencesPageHarness> {
    return new HarnessPredicate(AdwPreferencesPageHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The page's name (its aria-label). */
  async getTitle(): Promise<string> {
    return (await (await this.host()).getAttribute('aria-label')) ?? '';
  }

  async getDescription(): Promise<string> {
    return (await (await this.descriptionEl())?.text()) ?? '';
  }

  async getGroups(filters: PreferencesGroupHarnessFilters = {}): Promise<AdwPreferencesGroupHarness[]> {
    return this.locatorForAll(AdwPreferencesGroupHarness.with(filters))();
  }
}
