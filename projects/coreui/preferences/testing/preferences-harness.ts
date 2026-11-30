// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiActionRowHarness, ActionRowHarnessFilters } from 'commonpoint-health-coreui/list/testing';

export interface PreferencesGroupHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-preferences-group`. */
export class CpuiPreferencesGroupHarness extends ComponentHarness {
  static hostSelector = '.cpui-preferences-group';

  private readonly titleEl = this.locatorForOptional('.header .title');
  private readonly descriptionEl = this.locatorForOptional('.header .description');
  private readonly list = this.locatorFor('.cpui-list');

  static with(options: PreferencesGroupHarnessFilters = {}): HarnessPredicate<CpuiPreferencesGroupHarness> {
    return new HarnessPredicate(CpuiPreferencesGroupHarness, options).addOption('title', options.title, (h, title) =>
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
  async getRows(filters: ActionRowHarnessFilters = {}): Promise<CpuiActionRowHarness[]> {
    return this.locatorForAll(CpuiActionRowHarness.with(filters))();
  }
}

export interface PreferencesPageHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-preferences-page`. */
export class CpuiPreferencesPageHarness extends ComponentHarness {
  static hostSelector = '.cpui-preferences-page';

  private readonly descriptionEl = this.locatorForOptional('.box > .description');

  static with(options: PreferencesPageHarnessFilters = {}): HarnessPredicate<CpuiPreferencesPageHarness> {
    return new HarnessPredicate(CpuiPreferencesPageHarness, options).addOption('title', options.title, (h, title) =>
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

  async getGroups(filters: PreferencesGroupHarnessFilters = {}): Promise<CpuiPreferencesGroupHarness[]> {
    return this.locatorForAll(CpuiPreferencesGroupHarness.with(filters))();
  }
}
