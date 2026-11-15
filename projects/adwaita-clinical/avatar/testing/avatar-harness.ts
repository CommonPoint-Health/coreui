// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface AvatarHarnessFilters extends BaseHarnessFilters {
  /** Accessible name. */
  label?: string | RegExp;
}

/** Harness for `adw-avatar`. */
export class AdwAvatarHarness extends ComponentHarness {
  static hostSelector = '.adw-avatar';

  private readonly initialsEl = this.locatorForOptional('.adw-avatar-initials');
  private readonly image = this.locatorForOptional('.adw-avatar-image');
  private readonly icon = this.locatorForOptional('.adw-avatar-icon');

  static with(options: AvatarHarnessFilters = {}): HarnessPredicate<AdwAvatarHarness> {
    return new HarnessPredicate(AdwAvatarHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** The initials shown, or null. */
  async getInitials(): Promise<string | null> {
    return (await this.initialsEl())?.text() ?? null;
  }

  /** The colour class number (1–14). */
  async getColor(): Promise<number> {
    const cls = (await (await this.host()).getAttribute('class')) ?? '';
    return Number(/\bcolor(\d+)\b/.exec(cls)?.[1] ?? NaN);
  }

  /** What is shown: the image, the initials or the icon. */
  async getContent(): Promise<'image' | 'initials' | 'icon'> {
    if (await this.image()) return 'image';
    if (await this.initialsEl()) return 'initials';
    if (await this.icon()) return 'icon';
    throw new Error('Empty avatar');
  }

  async getSize(): Promise<number> {
    return (await (await this.host()).getDimensions()).width;
  }
}
