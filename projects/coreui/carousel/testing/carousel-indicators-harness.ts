// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** What the dots and the lines share. */
abstract class CarouselIndicatorHarnessBase extends ComponentHarness {
  /** Hidden with fewer than two pages. */
  async isEmpty(): Promise<boolean> {
    return (await this.host()).hasClass('empty');
  }

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }
}

/** Harness for `cpui-carousel-indicator-dots`. */
export class CpuiCarouselIndicatorDotsHarness extends CarouselIndicatorHarnessBase {
  static hostSelector = '.cpui-carousel-indicator-dots';

  private readonly dots = this.locatorForAll('.dot');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiCarouselIndicatorDotsHarness> {
    return new HarnessPredicate(CpuiCarouselIndicatorDotsHarness, options);
  }

  /** One dot per page. */
  async getCount(): Promise<number> {
    return (await this.dots()).length;
  }

  /** Index of the dot for the page nearest the position, or -1. */
  async getCurrentIndex(): Promise<number> {
    const dots = await this.dots();
    const current = await Promise.all(dots.map((d) => d.hasClass('current')));
    return current.indexOf(true);
  }
}

/** Harness for `cpui-carousel-indicator-lines`. */
export class CpuiCarouselIndicatorLinesHarness extends CarouselIndicatorHarnessBase {
  static hostSelector = '.cpui-carousel-indicator-lines';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiCarouselIndicatorLinesHarness> {
    return new HarnessPredicate(CpuiCarouselIndicatorLinesHarness, options);
  }

  /** One line per page (the moving active line is not counted). */
  async getCount(): Promise<number> {
    return (await this.locatorForAll('.line:not(.active)')()).length;
  }
}
