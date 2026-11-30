// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface AvatarHarnessFilters extends BaseHarnessFilters {
  /** Accessible name. */
  label?: string | RegExp;
}

/** Harness for `cpui-avatar`. */
export class CpuiAvatarHarness extends ComponentHarness {
  static hostSelector = '.cpui-avatar';

  private readonly initialsEl = this.locatorForOptional('.cpui-avatar-initials');
  private readonly image = this.locatorForOptional('.cpui-avatar-image');
  private readonly icon = this.locatorForOptional('.cpui-avatar-icon');

  static with(options: AvatarHarnessFilters = {}): HarnessPredicate<CpuiAvatarHarness> {
    return new HarnessPredicate(CpuiAvatarHarness, options).addOption('label', options.label, (h, label) =>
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
