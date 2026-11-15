// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness } from '@angular/cdk/testing';

/** Harness for `hr[adw-separator]`. */
export class AdwSeparatorHarness extends ComponentHarness {
  static hostSelector = '.adw-separator';

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  async isSpacer(): Promise<boolean> {
    return (await this.host()).hasClass('spacer');
  }
}
