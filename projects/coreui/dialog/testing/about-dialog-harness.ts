// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness, TestKey } from '@angular/cdk/testing';
import { CpuiActionRowHarness, CpuiLinkRowHarness } from 'commonpoint-health-coreui/list/testing';
import { CpuiPreferencesPageHarness } from 'commonpoint-health-coreui/preferences/testing';

/** The about dialog's subpages (CpuiAboutDialog's navigation page tags). */
export type AboutDialogPage = 'credits' | 'legal' | 'acknowledgements';

/** A titled group of rows on an about dialog page. */
export interface AboutDialogGroup {
  title: string;
  rows: { title: string; subtitle: string }[];
}

const SHOWN = '.cpui-about-dialog .cpui-navigation-page:not([hidden])';

/**
 * Harness for an open `cpui-about-dialog` (decision 0067). It lives in the CDK
 * overlay container: load it with `TestbedHarnessEnvironment.documentRootLoader`.
 */
export class CpuiAboutDialogHarness extends ComponentHarness {
  static hostSelector = '.cpui-dialog-host:has(.cpui-about-dialog)';

  /** The dialog's name (`title`, default "About"). */
  async getTitle(): Promise<string> {
    return (await (await this.host()).getAttribute('aria-label')) ?? '';
  }

  async getApplicationName(): Promise<string> {
    return this.textOf('.app-details .app-name');
  }

  async getDeveloperName(): Promise<string> {
    return this.textOf('.app-details .developer-name');
  }

  async getVersion(): Promise<string> {
    return this.textOf('.app-details .app-version');
  }

  /** Clicks the version button, which copies the version. */
  async clickVersion(): Promise<void> {
    return (await this.locatorFor('.app-details .app-version')()).click();
  }

  /** The link rows on the main page (website, links, support, issues). */
  async getLinks(): Promise<{ title: string; uri: string | null }[]> {
    const rows = await this.locatorForAll(CpuiLinkRowHarness.with({ ancestor: '.main-page .links' }))();
    return Promise.all(rows.map(async (r) => ({ title: await r.getTitle(), uri: await r.getUri() })));
  }

  /** The page shown: `main`, `credits`, `legal` or `acknowledgements` (the last one entered while sliding). */
  async getVisiblePage(): Promise<string> {
    const pages = await this.locatorForAll(`${SHOWN} .cpui-preferences-page`)();
    const page = pages.at(-1);
    if (!page) return '';
    for (const tag of ['main-page', 'credits', 'legal', 'acknowledgements']) {
      if (await page.hasClass(tag)) return tag === 'main-page' ? 'main' : tag;
    }
    return '';
  }

  /** Activates the Credits, Legal or Acknowledgements row on the main page. */
  async openPage(page: AboutDialogPage): Promise<void> {
    return (await this.locatorFor(`.main-page .${page}-row .cpui-row-activator`)()).click();
  }

  /** The groups of the subpage shown, with their rows. */
  async getGroups(): Promise<AboutDialogGroup[]> {
    const pages = await this.locatorForAll(CpuiPreferencesPageHarness.with({ selector: `${SHOWN} .subpage` }))();
    const page = pages.at(-1);
    if (!page) return [];
    const groups = await page.getGroups();
    return Promise.all(
      groups.map(async (group) => ({
        title: await group.getTitle(),
        rows: await Promise.all(
          (await group.getRows()).map(async (row: CpuiActionRowHarness) => ({
            title: await row.getTitle(),
            subtitle: await row.getSubtitle(),
          })),
        ),
      })),
    );
  }

  /** The text of each licence notice on the Legal page. */
  async getLegalNotices(): Promise<string[]> {
    const count = (await this.locatorForAll(`${SHOWN} .legal-section`)()).length;
    const notices: string[] = [];
    for (let i = 1; i <= count; i++) {
      const parts = await this.locatorForAll(`${SHOWN} section.legal-section:nth-of-type(${i}) > *`)();
      const texts = await Promise.all(parts.map(async (p) => (await p.text()).trim()));
      notices.push(texts.filter(Boolean).join(' ').replace(/\s+/g, ' '));
    }
    return notices;
  }

  /** The licence links in the Legal page's notices. */
  async getLicenseLinks(): Promise<{ text: string; href: string | null }[]> {
    const links = await this.locatorForAll(`${SHOWN} .legal-section a`)();
    return Promise.all(links.map(async (a) => ({ text: (await a.text()).trim(), href: await a.getAttribute('href') })));
  }

  /** Goes back with the shown page's back button. */
  async goBack(): Promise<void> {
    const buttons = await this.locatorForAll(`${SHOWN} .cpui-header-bar button.back`)();
    const button = buttons.at(-1);
    if (!button) throw Error('The shown page has no back button.');
    return button.click();
  }

  /** Whether the shown page has a back button. */
  async hasBackButton(): Promise<boolean> {
    return (await this.locatorForAll(`${SHOWN} .cpui-header-bar button.back`)()).length > 0;
  }

  /** Presses Escape on the focused element (the shown page when nothing in the dialog has focus). */
  async pressEscape(): Promise<void> {
    const pages = await this.locatorForAll(SHOWN)();
    const page = pages.at(-1);
    if (!page) throw Error('No page is shown.');
    return page.sendKeys(TestKey.ESCAPE);
  }

  /** Whether the Credits, Legal or Acknowledgements row on the main page has focus. */
  async isPageRowFocused(page: AboutDialogPage): Promise<boolean> {
    const activator = await this.locatorForOptional(`.main-page .${page}-row .cpui-row-activator`)();
    return (await activator?.isFocused()) ?? false;
  }

  private async textOf(selector: string): Promise<string> {
    const el = await this.locatorForOptional(selector)();
    return el ? (await el.text()).trim() : '';
  }
}
