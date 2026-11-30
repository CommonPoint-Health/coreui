// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `[cpuiScrolledWindow]`. */
export class CpuiScrolledWindowHarness extends ComponentHarness {
  static hostSelector = '.cpui-scrolled-window';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiScrolledWindowHarness> {
    return new HarnessPredicate(CpuiScrolledWindowHarness, options);
  }

  /** The edges with an undershoot shade, in the order top, bottom, start, end. */
  async getUndershoot(): Promise<string[]> {
    const host = await this.host();
    const edges = ['top', 'bottom', 'start', 'end'];
    const on = await Promise.all(edges.map((edge) => host.hasClass(`undershoot-${edge}`)));
    return edges.filter((_, i) => on[i]);
  }
}
