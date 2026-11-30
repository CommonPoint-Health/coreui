// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Clipboard } from '@angular/cdk/clipboard';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiAboutDialog } from './about-dialog';
import { CPUI_LIBRARY_CREDITS } from './library-credits';
import { CpuiAboutDialogHarness } from './testing/about-dialog-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiAboutDialog],
  template: `
    <button id="opener" (click)="open.set(true)">About</button>
    <cpui-about-dialog [(open)]="open" applicationName="CommonPoint" applicationIcon="hospital-symbolic"
                      developerName="CommonPoint contributors" version="2.4.0" website="https://example.org"
                      issueUrl="https://example.org/issues" [links]="[{ title: 'Documentation', url: 'https://example.org/docs' }]"
                      [developers]="['CommonPoint maintainers', 'Ada Lovelace <ada@example.org>', 'Grace Hopper https://example.org/grace']"
                      [creditSections]="[{ title: 'Clinical advisers', people: ['GIMC care team'] }]"
                      translatorCredits="Équipe française"
                      copyright="© 2026 CommonPoint contributors" licenseType="AGPL-3.0-or-later"
                      [legalSections]="[{ title: 'Chart engine', copyright: '© 2025 Example', license: 'Custom terms' }]"
                      [acknowledgementSections]="[{ title: 'Funded by', people: ['GIMC'] }]" />
  `,
})
class Host {
  readonly open = signal(true);
}

const settle = () => new Promise((r) => setTimeout(r, 20));

describe('CpuiAboutDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    fixture.detectChanges();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await root.getHarness(CpuiAboutDialogHarness);
    const step = async () => {
      fixture.detectChanges();
      await settle();
      fixture.detectChanges();
    };
    return { fixture, dialog, step };
  }

  it('shows the application details and links on the main page', async () => {
    const { dialog } = await setup();
    expect(await dialog.getTitle()).toBe('About');
    expect(await dialog.getApplicationName()).toBe('CommonPoint');
    expect(await dialog.getDeveloperName()).toBe('CommonPoint contributors');
    expect(await dialog.getVersion()).toBe('2.4.0');
    expect(await dialog.getLinks()).toEqual([
      { title: 'Website', uri: 'https://example.org' },
      { title: 'Documentation', uri: 'https://example.org/docs' },
      { title: 'Report an Issue', uri: 'https://example.org/issues' },
    ]);
    expect(await dialog.getVisiblePage()).toBe('main');
    expect(await dialog.hasBackButton()).toBe(false);
  });

  it('the version button copies the version and says so in a toast', async () => {
    const { dialog, step } = await setup();
    const copy = vi.spyOn(TestBed.inject(Clipboard), 'copy').mockReturnValue(true);
    await dialog.clickVersion();
    await step();
    expect(copy).toHaveBeenCalledWith('2.4.0');
    expect(document.querySelector('.cpui-about-dialog .toasts')?.textContent).toContain('Copied to clipboard');
    const button = document.querySelector('.cpui-about-dialog .app-version')!;
    expect(button.getAttribute('aria-label')).toBe('Copy version 2.4.0');
  });

  it('Credits: the app’s sections, links from emails and URLs, then the translators with the library’s', async () => {
    const { dialog, step } = await setup();
    await dialog.openPage('credits');
    await step();
    expect(await dialog.getVisiblePage()).toBe('credits');
    expect(await dialog.hasBackButton()).toBe(true);
    const groups = await dialog.getGroups();
    expect(groups.map((g) => g.title)).toEqual(['Developers', 'Clinical advisers', 'Translators']);
    expect(groups[0]!.rows.map((r) => r.title)).toEqual(['CommonPoint maintainers', 'Ada Lovelace', 'Grace Hopper']);
    const links = [...document.querySelectorAll('.cpui-about-dialog .credits .cpui-link-row a.cpui-row-activator')].map((a) =>
      a.getAttribute('href'),
    );
    expect(links).toEqual(['mailto:ada@example.org', 'https://example.org/grace']);
    expect(groups[2]!.rows).toEqual([
      { title: 'Équipe française', subtitle: '' },
      { title: 'GNOME translation teams', subtitle: 'ar, de, es, fi, fr, nl, pt, sv' },
    ]);
  });

  it('Legal: the app’s licence notice with its link, its sections, then the library and NOTICE’s works', async () => {
    const { dialog, step } = await setup();
    await dialog.openPage('legal');
    await step();
    const notices = await dialog.getLegalNotices();
    expect(notices[0]).toBe(
      'CommonPoint © 2026 CommonPoint contributors This application comes with absolutely no warranty. See the ' +
        'GNU Affero General Public License, version 3 or later for details.',
    );
    expect(notices[1]).toBe('Chart engine © 2025 Example Custom terms');
    expect(notices[2]).toContain('CommonPoint Health CoreUI');
    expect(notices[2]).toContain('GNU Lesser General Public License, version 3 or later');
    expect(await dialog.getLicenseLinks()).toEqual([
      { text: 'GNU Affero General Public License, version 3 or later', href: 'https://www.gnu.org/licenses/agpl-3.0.html' },
      { text: 'GNU Lesser General Public License, version 3 or later', href: 'https://www.gnu.org/licenses/lgpl-3.0.html' },
    ]);
    const works = [...document.querySelectorAll('.cpui-about-dialog .library-works .cpui-action-row')].map(
      (row) => `${row.querySelector('span.title')!.textContent!.trim()} ${row.querySelector('[cpuiRowSuffix]')!.textContent!.trim()}`,
    );
    expect(works).toEqual(CPUI_LIBRARY_CREDITS.works.map((w) => `${w.name} ${w.license}`));
  });

  it('Acknowledgements: the app’s sections, then what the library is built with', async () => {
    const { dialog, step } = await setup();
    await dialog.openPage('acknowledgements');
    await step();
    const groups = await dialog.getGroups();
    expect(groups.map((g) => g.title)).toEqual(['Funded by', 'Built with']);
    expect(groups[1]!.rows.map((r) => r.title)).toEqual(CPUI_LIBRARY_CREDITS.acknowledgements.map((a) => a.name));
  });

  it('Back and Escape return to the main page with focus on the row; Escape there closes', async () => {
    const { fixture, dialog, step } = await setup();
    const row = document.querySelector<HTMLElement>('.cpui-about-dialog .legal-row .cpui-row-activator')!;
    row.focus();
    await dialog.openPage('legal');
    await step();
    expect(await dialog.getVisiblePage()).toBe('legal');
    await dialog.goBack();
    await step();
    expect(await dialog.getVisiblePage()).toBe('main');
    expect(await dialog.isPageRowFocused('legal')).toBe(true);

    document.querySelector<HTMLElement>('.cpui-about-dialog .credits-row .cpui-row-activator')!.focus();
    await dialog.openPage('credits');
    await step();
    await dialog.pressEscape();
    await step();
    expect(await dialog.getVisiblePage()).toBe('main');
    expect(await dialog.isPageRowFocused('credits')).toBe(true);
    expect(fixture.componentInstance.open()).toBe(true);

    await dialog.pressEscape();
    await step();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});
