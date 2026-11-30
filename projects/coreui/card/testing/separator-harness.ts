// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness } from '@angular/cdk/testing';

/** Harness for `hr[cpui-separator]`. */
export class CpuiSeparatorHarness extends ComponentHarness {
  static hostSelector = '.cpui-separator';

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  async isSpacer(): Promise<boolean> {
    return (await this.host()).hasClass('spacer');
  }
}
