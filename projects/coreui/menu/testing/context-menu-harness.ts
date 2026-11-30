// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ContextMenuHarnessFilters extends BaseHarnessFilters {}

/** Harness for an element with a context menu (`[cpuiContextMenu]`). */
export class CpuiContextMenuHarness extends ComponentHarness {
  static hostSelector = '[data-cpui-context-menu]';

  static with(options: ContextMenuHarnessFilters = {}): HarnessPredicate<CpuiContextMenuHarness> {
    return new HarnessPredicate(CpuiContextMenuHarness, options);
  }

  /** Opens the context menu with a right click or Shift+F10. */
  async openContextMenu(via: 'mouse' | 'keyboard' = 'mouse'): Promise<void> {
    const host = await this.host();
    if (via === 'keyboard') return host.sendKeys({ shift: true }, TestKey.F10);
    return host.dispatchEvent('contextmenu', { button: 2 });
  }
}
