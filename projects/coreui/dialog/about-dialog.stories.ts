// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiAboutDialog } from './about-dialog';

/** The mockup's CommonPoint about dialog, open on render (decision 0067, mockup `about-dialog`). */
@Component({
  selector: 'cpui-about-dialog-demo',
  imports: [CpuiAboutDialog, CpuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="background" style="padding: 16px">
      <button cpui-button (click)="open.set(true)">About CommonPoint</button>
    </div>
    <cpui-about-dialog [(open)]="open" applicationName="CommonPoint" applicationIcon="hospital-symbolic"
                      developerName="CommonPoint contributors" version="2.4.0" website="https://example.org"
                      issueUrl="https://example.org/issues"
                      [developers]="['CommonPoint maintainers', 'CommonPoint contributors']"
                      [creditSections]="[{ title: 'Clinical advisers', people: ['GIMC care team'] }]"
                      copyright="© 2026 CommonPoint contributors" licenseType="AGPL-3.0-or-later"
                      [presentation]="presentation()" />
  `,
})
class AboutDialogDemo {
  readonly presentation = input<'auto' | 'floating' | 'bottom-sheet'>('auto');
  protected readonly open = signal(true);
}

const meta: Meta<AboutDialogDemo> = {
  title: 'Dialogs/About Dialog',
  component: AboutDialogDemo,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/dialog`. `cpui-about-dialog` (CpuiAboutDialog, decision 0067): the main ' +
          'page shows `applicationIcon` (an icon name) or `applicationIconSrc`, `applicationName`, ' +
          '`developerName` and `version` (a button that copies it, with a toast), then link rows for `website`, ' +
          '`links`, `supportUrl` and `issueUrl`, and rows that slide in the Credits (`developers`, `designers`, ' +
          '`artists`, `documenters`, `creditSections`, `translatorCredits`; "Name <email>" or "Name https://…" ' +
          'become link rows), Legal (`copyright`, `licenseType` as an SPDX identifier or `license` text, ' +
          '`legalSections`) and Acknowledgements (`acknowledgementSections`) pages. The library\'s own credits ' +
          '(`CPUI_LIBRARY_CREDITS`: its licence, the works NOTICE lists, the GNOME translators, what it is built ' +
          'with) are added to those pages, so every app shows the same ones. Back or Escape returns to the main ' +
          'page with focus on the row that opened the page; Escape there closes. `[(open)]`, `title` (default ' +
          '"About"), `presentation`, `canClose`, `closed`. Harness: `CpuiAboutDialogHarness` in ' +
          '`commonpoint-health-coreui/dialog/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AboutDialogDemo>;

const dialogOpen = async () => {
  await waitFor(() => expect(document.querySelector('.cpui-about-dialog .app-details')).not.toBeNull());
  return document.querySelector('.cpui-dialog-host') as HTMLElement;
};

const settled = async (host: HTMLElement) =>
  waitFor(() => expect(host.querySelector('.cpui-navigation-view.transition-running')).toBeNull());

/** The main page: icon, name, developer, version, links and the three pages. */
export const MainPage: Story = {
  play: async () => {
    const host = await dialogOpen();
    expect(within(host).getByRole('heading', { name: 'CommonPoint' })).toBeTruthy();
    expect(within(host).getByRole('button', { name: 'Copy version 2.4.0' })).toBeTruthy();
  },
};

export const Credits: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Credits' }));
    await waitFor(() => expect(host.querySelector('.subpage.credits')).not.toBeNull());
    await settled(host);
  },
};

export const Legal: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Legal' }));
    await waitFor(() => expect(host.querySelector('.subpage.legal .library-works')).not.toBeNull());
    await settled(host);
  },
};

export const Acknowledgements: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Acknowledgements' }));
    await waitFor(() => expect(host.querySelector('.subpage.acknowledgements')).not.toBeNull());
    await settled(host);
  },
};

/** Escape goes back to the main page, focus on the row that opened the page; Escape again closes. */
export const EscapeGoesBack: Story = {
  tags: ['no-visual'],
  play: async () => {
    const host = await dialogOpen();
    // The dialog moves focus into itself once it has opened: wait for that before choosing a row.
    await waitFor(() => expect(host.contains(document.activeElement)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 300));
    const row = within(host).getByRole('button', { name: 'Legal' });
    row.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(host.querySelector('.subpage.legal')).not.toBeNull());
    await settled(host);
    // Keyboard focus on the back button shows its tooltip: the first Escape hides it (WCAG 1.4.13).
    if (document.querySelector('.cpui-tooltip')) await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(row));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.querySelector('.cpui-about-dialog')).toBeNull());
  },
};

export const BottomSheet: Story = {
  args: { presentation: 'bottom-sheet' },
};
