// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';

export interface LinkRowHarnessFilters extends ActionRowHarnessFilters {
  uri?: string | RegExp;
}

/** Harness for `cpui-link-row`. */
export class CpuiLinkRowHarness extends CpuiActionRowHarness {
  static override hostSelector = '.cpui-link-row';

  private readonly link = this.locatorForOptional('a.cpui-row-activator');
  private readonly iconEl = this.locatorFor('.suffixes > .link-icon');

  static override with(options: LinkRowHarnessFilters = {}): HarnessPredicate<CpuiLinkRowHarness> {
    return new HarnessPredicate(CpuiLinkRowHarness, options)
      .addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title))
      .addOption('uri', options.uri, (h, uri) => HarnessPredicate.stringMatches(h.getUri(), uri));
  }

  /** The link's address (`href`), or null while disabled or in a selectable list. */
  async getUri(): Promise<string | null> {
    return (await (await this.link())?.getAttribute('href')) ?? null;
  }

  /** Where the link opens (`target`), or null for the same tab. */
  async getTarget(): Promise<string | null> {
    return (await (await this.link())?.getAttribute('target')) ?? null;
  }

  /** The suffix icon: `cpui-external-link-symbolic` or `cpui-mail-send-symbolic`. */
  async getIconName(): Promise<string | null> {
    return (await this.iconEl()).getAttribute('data-cpui-icon');
  }

  /** Whether the link has been opened (`.visited`). */
  async isVisited(): Promise<boolean> {
    return (await this.host()).hasClass('visited');
  }
}

export interface ListHeaderHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
}

/** Harness for `cpui-list-header`. */
export class CpuiListHeaderHarness extends ComponentHarness {
  static hostSelector = '.cpui-list-header';

  private readonly textEl = this.locatorFor('.cpui-list-header-text');

  static with(options: ListHeaderHarnessFilters = {}): HarnessPredicate<CpuiListHeaderHarness> {
    return new HarnessPredicate(CpuiListHeaderHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  /** `listitem` in a plain list, `presentation` in a selectable one. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  /** The heading level, or null when the header is not a heading. */
  async getLevel(): Promise<number | null> {
    const el = await this.textEl();
    if ((await el.getAttribute('role')) !== 'heading') return null;
    return Number(await el.getAttribute('aria-level'));
  }
}
