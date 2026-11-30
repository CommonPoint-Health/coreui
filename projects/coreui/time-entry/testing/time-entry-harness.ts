// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';

export interface TimeEntryHarnessFilters extends BaseHarnessFilters {}

/** A segment of the time: `hour`, `minute` or `period`. */
export type TimeSegmentName = 'hour' | 'minute' | 'period';

/** Harness for `cpui-time-entry`. */
export class CpuiTimeEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-time-entry';

  private readonly group = this.locatorFor('.time-field');
  private readonly listButton = this.locatorForOptional('.time-field > button');
  private readonly documentRoot = this.documentRootLocatorFactory();

  static with(options: TimeEntryHarnessFilters = {}): HarnessPredicate<CpuiTimeEntryHarness> {
    return new HarnessPredicate(CpuiTimeEntryHarness, options);
  }

  private async segment(name: TimeSegmentName): Promise<TestElement> {
    return this.locatorFor(`.segment[data-cpui-segment="${name}"]`)();
  }

  /** The segments' text in order ("09", ":", "30", "AM" without separators). */
  async getSegmentTexts(): Promise<string[]> {
    const segs = await this.locatorForAll('.segment')();
    return Promise.all(segs.map(async (s) => (await s.text()).trim()));
  }

  /** The time as shown, separators included ("09:30 AM"), or "--:-- --" when empty. */
  async getText(): Promise<string> {
    return (await (await this.locatorFor('.segments')()).text()).replace(/\s+/g, ' ').trim();
  }

  async hasSegment(name: TimeSegmentName): Promise<boolean> {
    return (await this.locatorForOptional(`.segment[data-cpui-segment="${name}"]`)()) !== null;
  }

  async focusSegment(name: TimeSegmentName): Promise<void> {
    return (await this.segment(name)).focus();
  }

  /** Sends keys to a segment (focusing it first). */
  async pressKeys(name: TimeSegmentName, ...keys: (string | TestKey)[]): Promise<void> {
    const seg = await this.segment(name);
    await seg.focus();
    return seg.sendKeys(...keys);
  }

  /**
   * Types digits or letters starting in a segment, one key at a time, as a
   * person types: later keys go to whichever segment focus has moved on to.
   */
  async typeInto(name: TimeSegmentName, text: string): Promise<void> {
    let target = await this.segment(name);
    await target.focus();
    for (const ch of text) {
      await target.sendKeys(ch);
      target = (await this.focusedSegment()) ?? target;
    }
  }

  /** The segment with focus, or null. */
  private async focusedSegment(): Promise<TestElement | null> {
    for (const s of await this.locatorForAll('.segment')()) if (await s.isFocused()) return s;
    return null;
  }

  /** The name of the segment with focus, or null. */
  async getFocusedSegment(): Promise<TimeSegmentName | null> {
    const s = await this.focusedSegment();
    return s ? ((await s.getAttribute('data-cpui-segment')) as TimeSegmentName) : null;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.group()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('disabled');
  }

  /** Opens the list of times with the clock button. */
  async openList(): Promise<void> {
    const button = await this.listButton();
    if (!button) throw new Error('The time entry has no list.');
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
  }

  async isListOpen(): Promise<boolean> {
    return (await (await this.listButton())?.getAttribute('aria-expanded')) === 'true';
  }

  /** The list's options: text, and whether each is unavailable or selected. */
  async getListOptions(): Promise<{ text: string; unavailable: boolean; selected: boolean }[]> {
    const id = await (await this.listButton())?.getAttribute('aria-controls');
    if (!id) return [];
    const options = await this.documentRoot.locatorForAll(`#${id} [role="option"]`)();
    return Promise.all(
      options.map(async (o) => ({
        text: (await o.text({ exclude: '.visually-hidden' })).trim(),
        // Drawn unavailable; with allowOverride it can still be picked (not aria-disabled).
        unavailable: await o.hasClass('unavailable'),
        selected: (await o.getAttribute('aria-selected')) === 'true',
      })),
    );
  }

  /** Clicks the list option with this text. */
  async pickFromList(text: string): Promise<void> {
    const id = await (await this.listButton())?.getAttribute('aria-controls');
    if (!id) throw new Error('The list is not open.');
    for (const o of await this.documentRoot.locatorForAll(`#${id} [role="option"]`)()) {
      if ((await o.text({ exclude: '.visually-hidden' })).trim() === text) return o.click();
    }
    throw new Error(`No option "${text}".`);
  }

  /** Whether the value overrides an unavailable time (decision 0070). */
  async isOverridden(): Promise<boolean> {
    return (await this.host()).hasClass('overridden');
  }

  /** The override's description read to screen readers ("Overridden: …"), or null. */
  async getOverrideDescription(): Promise<string | null> {
    const el = await this.locatorForOptional('[id*="-override"]')();
    return el ? (await el.text()).trim() : null;
  }
}
