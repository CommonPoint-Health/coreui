// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-wrap-box`. */
export class CpuiWrapBoxHarness extends ComponentHarness {
  static hostSelector = '.cpui-wrap-box';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiWrapBoxHarness> {
    return new HarnessPredicate(CpuiWrapBoxHarness, options);
  }

  /** `horizontal` or `vertical`. */
  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** `none`, `fill` or `spread`. */
  async getJustify(): Promise<'none' | 'fill' | 'spread'> {
    const host = await this.host();
    if (await host.hasClass('justify-fill')) return 'fill';
    if (await host.hasClass('justify-spread')) return 'spread';
    return 'none';
  }

  /** Whether the last line is justified too. */
  async isJustifyLastLine(): Promise<boolean> {
    return (await this.host()).hasClass('justify-last-line');
  }

  /** `start-to-end` or `end-to-start`. */
  async getPackDirection(): Promise<'start-to-end' | 'end-to-start'> {
    return (await (await this.host()).hasClass('end-to-start')) ? 'end-to-start' : 'start-to-end';
  }

  /** Whether lines wrap in reverse. */
  async isWrapReverse(): Promise<boolean> {
    return (await this.host()).hasClass('wrap-reverse');
  }

  /** Whether all lines take the same size. */
  async isLineHomogeneous(): Promise<boolean> {
    return (await this.host()).hasClass('line-homogeneous');
  }

  /** Where unjustified lines sit: `start`, `center` or `end`. */
  async getAlign(): Promise<string | null> {
    return (await this.host()).getAttribute('data-cpui-align');
  }

  /** Child and line spacing as CSS. */
  async getSpacing(): Promise<{ child: string; line: string }> {
    const host = await this.host();
    return {
      child: await host.getCssValue('--cpui-wrap-child-spacing'),
      line: await host.getCssValue('--cpui-wrap-line-spacing'),
    };
  }
}
