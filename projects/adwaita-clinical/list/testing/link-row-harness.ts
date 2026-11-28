// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';

export interface LinkRowHarnessFilters extends ActionRowHarnessFilters {
  uri?: string | RegExp;
}

/** Harness for `adw-link-row`. */
export class AdwLinkRowHarness extends AdwActionRowHarness {
  static override hostSelector = '.adw-link-row';

  private readonly link = this.locatorForOptional('a.adw-row-activator');
  private readonly iconEl = this.locatorFor('.suffixes > .link-icon');

  static override with(options: LinkRowHarnessFilters = {}): HarnessPredicate<AdwLinkRowHarness> {
    return new HarnessPredicate(AdwLinkRowHarness, options)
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

  /** The suffix icon: `adw-external-link-symbolic` or `adw-mail-send-symbolic`. */
  async getIconName(): Promise<string | null> {
    return (await this.iconEl()).getAttribute('data-ac-icon');
  }

  /** Whether the link has been opened (`.visited`). */
  async isVisited(): Promise<boolean> {
    return (await this.host()).hasClass('visited');
  }
}

export interface ListHeaderHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
}

/** Harness for `adw-list-header`. */
export class AdwListHeaderHarness extends ComponentHarness {
  static hostSelector = '.adw-list-header';

  private readonly textEl = this.locatorFor('.adw-list-header-text');

  static with(options: ListHeaderHarnessFilters = {}): HarnessPredicate<AdwListHeaderHarness> {
    return new HarnessPredicate(AdwListHeaderHarness, options).addOption('text', options.text, (h, text) =>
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
