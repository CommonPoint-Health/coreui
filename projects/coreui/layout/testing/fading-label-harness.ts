// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface FadingLabelHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `cpui-fading-label`. */
export class CpuiFadingLabelHarness extends ComponentHarness {
  static hostSelector = '.cpui-fading-label';

  static with(options: FadingLabelHarnessFilters = {}): HarnessPredicate<CpuiFadingLabelHarness> {
    return new HarnessPredicate(CpuiFadingLabelHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  /** The whole text, also where it is cut. */
  async getLabel(): Promise<string> {
    return (await this.locatorFor('.label')()).text();
  }

  /** Whether the text is cut and faded. */
  async isClipped(): Promise<boolean> {
    const host = await this.host();
    return (await host.hasClass('fade-start')) || (await host.hasClass('fade-end'));
  }

  /** Which edges fade: `start`, `end`, both or none. */
  async getFadedEdges(): Promise<Array<'start' | 'end'>> {
    const host = await this.host();
    const edges: Array<'start' | 'end'> = [];
    if (await host.hasClass('fade-start')) edges.push('start');
    if (await host.hasClass('fade-end')) edges.push('end');
    return edges;
  }

  async getTooltip(): Promise<string | null> {
    return (await this.host()).getAttribute('title');
  }
}
