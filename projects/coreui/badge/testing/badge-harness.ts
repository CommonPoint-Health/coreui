// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import type { BadgeVariant } from 'commonpoint-health-coreui/badge';

export interface BadgeHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
}

const VARIANTS: BadgeVariant[] = ['accent', 'success', 'warning', 'error', 'urgent', 'critical'];

/** Harness for `cpui-badge`. */
export class CpuiBadgeHarness extends ComponentHarness {
  static hostSelector = '.cpui-badge';

  static with(options: BadgeHarnessFilters = {}): HarnessPredicate<CpuiBadgeHarness> {
    return new HarnessPredicate(CpuiBadgeHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async getVariant(): Promise<BadgeVariant> {
    const host = await this.host();
    for (const v of VARIANTS) if (await host.hasClass(v)) return v;
    return 'neutral';
  }
}

/** Harness for `cpui-indicator-bin`. */
export class CpuiIndicatorBinHarness extends ComponentHarness {
  static hostSelector = '.cpui-indicator-bin';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiIndicatorBinHarness> {
    return new HarnessPredicate(CpuiIndicatorBinHarness, options);
  }

  private readonly indicator = this.locatorForOptional('.indicator');

  /** Whether a dot or number shows. */
  async isShown(): Promise<boolean> {
    return !!(await this.indicator());
  }

  /** The number shown ("12", "999+"), or "" for a dot or nothing. */
  async getLabel(): Promise<string> {
    return (await (await this.indicator())?.text()) ?? '';
  }

  async needsAttention(): Promise<boolean> {
    return (await this.host()).hasClass('needs-attention');
  }

  /** The screen-reader description linked to the content, or "" when none. */
  async getDescription(): Promise<string> {
    return (await (await this.locatorForOptional('.visually-hidden')())?.text()) ?? '';
  }
}
