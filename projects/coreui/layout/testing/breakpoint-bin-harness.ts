// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-breakpoint-bin`. */
export class CpuiBreakpointBinHarness extends ComponentHarness {
  static hostSelector = '.cpui-breakpoint-bin';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiBreakpointBinHarness> {
    return new HarnessPredicate(CpuiBreakpointBinHarness, options);
  }

  /** The condition of the breakpoint that applies; null when none does (or before measuring). */
  async getCurrentBreakpoint(): Promise<string | null> {
    return (await this.host()).getAttribute('data-cpui-breakpoint');
  }
}
