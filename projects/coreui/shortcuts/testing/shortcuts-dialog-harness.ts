// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiEntryHarness } from 'commonpoint-health-coreui/entry/testing';
import { CpuiActionRowHarness } from 'commonpoint-health-coreui/list/testing';
import { CpuiShortcutLabelHarness } from './shortcut-label-harness';

/** GtkSearchEntry's default search delay, which the dialog's search keeps. */
const SEARCH_DELAY_MS = 150;

/** One shortcut row: its title and the keys of its accelerator. */
export interface ShortcutsDialogRow {
  title: string;
  keys: string[];
}

/**
 * Harness for the contents of the dialog `CpuiShortcutsDialogService` opens. The dialog is an
 * overlay: load it with `documentRootLoader`.
 */
export class CpuiShortcutsDialogHarness extends ComponentHarness {
  static hostSelector = '.cpui-shortcuts-dialog';

  private readonly searchField = this.locatorFor(CpuiEntryHarness.with({ selector: 'input[type=search]' }));
  private readonly sectionButtons = this.locatorForAll('.navigation-box button');
  private readonly emptyPage = this.locatorForOptional('.cpui-status-page');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiShortcutsDialogHarness> {
    return new HarnessPredicate(CpuiShortcutsDialogHarness, options);
  }

  /** Titles of the section buttons, shown with more than one titled section. */
  async getSectionTitles(): Promise<string[]> {
    return Promise.all((await this.sectionButtons()).map(async (b) => (await b.text()).trim()));
  }

  /** Shows only the section with this title, or every section again when it is already shown alone. */
  async toggleSection(title: string): Promise<void> {
    for (const button of await this.sectionButtons()) {
      if ((await button.text()).trim() === title) return button.click();
    }
    throw new Error(`The shortcuts dialog has no section "${title}".`);
  }

  /** The shortcuts shown, in order. */
  async getShortcuts(): Promise<ShortcutsDialogRow[]> {
    const rows = await this.locatorForAll(CpuiActionRowHarness.with({ selector: '.shortcut-row' }))();
    return Promise.all(
      rows.map(async (row) => ({
        title: await row.getTitle(),
        keys: await (await row.getHarnessInRow(CpuiShortcutLabelHarness)).getKeys(),
      })),
    );
  }

  /** Types into the search field and waits for the search to run. */
  async search(text: string): Promise<void> {
    await (await this.searchField()).setValue(text);
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS));
    await this.forceStabilize();
  }

  async getSearchText(): Promise<string> {
    return (await this.searchField()).getValue();
  }

  /** Presses Escape in the search field: clears a search, or closes the dialog. */
  async pressEscape(): Promise<void> {
    return (await this.searchField()).pressEscape();
  }

  /** Whether the search found nothing ("No Results Found"). */
  async isEmpty(): Promise<boolean> {
    return (await this.emptyPage()) !== null;
  }
}
