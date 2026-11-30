// SPDX-License-Identifier: LGPL-3.0-or-later
import { HarnessPredicate } from '@angular/cdk/testing';
import { CpuiRowHarnessBase, ListBoxRowHarnessFilters, rowPredicate } from './row-harness';

export interface ActionRowHarnessFilters extends ListBoxRowHarnessFilters {
  title?: string | RegExp;
  subtitle?: string | RegExp;
}

/** Harness for `cpui-action-row`. */
export class CpuiActionRowHarness extends CpuiRowHarnessBase {
  static hostSelector = '.cpui-action-row';

  private readonly titleEl = this.locatorForOptional('.header > .title > .title');
  private readonly subtitleEl = this.locatorForOptional('.header > .title > .subtitle');

  static with(options: ActionRowHarnessFilters = {}): HarnessPredicate<CpuiActionRowHarness> {
    return rowPredicate(CpuiActionRowHarness, options)
      .addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title))
      .addOption('subtitle', options.subtitle, (h, sub) => HarnessPredicate.stringMatches(h.getSubtitle(), sub));
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  async getSubtitle(): Promise<string> {
    return (await (await this.subtitleEl())?.text()) ?? '';
  }

  /** Whether the title can be selected (`titleSelectable`). */
  async isTitleSelectable(): Promise<boolean> {
    return (await (await this.titleEl())?.hasClass('selectable')) ?? false;
  }

  /** Whether the subtitle can be selected (`subtitleSelectable`). */
  async isSubtitleSelectable(): Promise<boolean> {
    return (await (await this.subtitleEl())?.hasClass('selectable')) ?? false;
  }

  /** Whether a body is set (`.has-body`). */
  async hasBody(): Promise<boolean> {
    return (await this.host()).hasClass('has-body');
  }

  /** Whether it is a property row (`.property`). */
  async isProperty(): Promise<boolean> {
    return (await this.host()).hasClass('property');
  }
}
