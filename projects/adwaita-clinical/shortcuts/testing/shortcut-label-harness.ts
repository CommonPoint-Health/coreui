// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface ShortcutLabelHarnessFilters extends BaseHarnessFilters {
  /** Matches the spoken text ("Ctrl+N"). */
  text?: string | RegExp;
}

/** Harness for `adw-shortcut-label` (also inside the shortcuts dialog). */
export class AdwShortcutLabelHarness extends ComponentHarness {
  static hostSelector = '.adw-shortcut-label';

  static with(options: ShortcutLabelHarnessFilters = {}): HarnessPredicate<AdwShortcutLabelHarness> {
    return new HarnessPredicate(AdwShortcutLabelHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  /** The keycaps' texts, in order. */
  async getKeys(): Promise<string[]> {
    const caps = await this.locatorForAll('.keycap')();
    return Promise.all(caps.map(async (c) => (await c.text()).trim()));
  }

  /** What screen readers read ("Ctrl+N"), or the disabled text. */
  async getText(): Promise<string> {
    const hidden = await this.locatorForOptional('.visually-hidden')();
    if (hidden) return (await hidden.text()).trim();
    return (await (await this.locatorFor('.separator')()).text()).trim();
  }
}
