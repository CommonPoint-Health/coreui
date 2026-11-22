// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `adw-breakpoint-bin`. */
export class AdwBreakpointBinHarness extends ComponentHarness {
  static hostSelector = '.adw-breakpoint-bin';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwBreakpointBinHarness> {
    return new HarnessPredicate(AdwBreakpointBinHarness, options);
  }

  /** The condition of the breakpoint that applies; null when none does (or before measuring). */
  async getCurrentBreakpoint(): Promise<string | null> {
    return (await this.host()).getAttribute('data-ac-breakpoint');
  }
}
