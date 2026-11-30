// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiActionRow, CpuiComboRow, CpuiEntryRow, CpuiExpanderRow, CpuiSwitchRow } from 'commonpoint-health-coreui/list';
import { CpuiAppearanceSettings } from 'commonpoint-health-coreui/settings';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiPreferencesDialog, CpuiPreferencesSubpage } from './preferences-dialog';
import { CpuiPreferencesGroup, CpuiPreferencesPage } from 'commonpoint-health-coreui/preferences';


/** A preferences dialog with three pages, open on render. */
@Component({
  selector: 'cpui-preferences-dialog-demo',
  imports: [
    CpuiPreferencesDialog,
    CpuiPreferencesSubpage,
    CpuiPreferencesPage,
    CpuiPreferencesGroup,
    CpuiActionRow,
    CpuiComboRow,
    CpuiOption,
    CpuiEntryRow,
    CpuiExpanderRow,
    CpuiSwitchRow,
    CpuiAppearanceSettings,
    CpuiToolbarView,
    CpuiTopBar,
    CpuiHeaderBar,
    CpuiButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button cpui-button (click)="open.set(true)">Preferences</button>
    <cpui-preferences-dialog #prefs [(open)]="open" [searchEnabled]="searchEnabled()" [contentWidth]="width()"
                            [contentHeight]="560">
      <cpui-preferences-page name="general" title="General" iconName="cogged-wheel-system-symbolic">
        <cpui-appearance-settings [rows]="['color-scheme', 'accent', 'density', 'font']" />
        <cpui-preferences-group title="Charting" description="How notes and results are entered">
          <cpui-switch-row title="Spell checking" subtitle="Underline unknown words in notes" [active]="true" />
          <cpui-action-row title="Note templates" activatable (activated)="prefs.pushSubpage('templates')">
            <span class="dimmed" cpuiRowSuffix>4</span>
          </cpui-action-row>
          <cpui-expander-row title="Advanced" subtitle="Rarely changed">
            <cpui-switch-row title="Show internal identifiers" />
          </cpui-expander-row>
        </cpui-preferences-group>
      </cpui-preferences-page>
      @if (pages() > 1) {
        <cpui-preferences-page name="alerts" title="Alerts" iconName="bell-symbolic">
          <cpui-preferences-group title="Notifications">
            <cpui-switch-row title="Critical results" subtitle="Always shown, even in Do Not Disturb" [active]="true" />
            <cpui-switch-row title="Routine results" />
            <cpui-combo-row title="Sound" [value]="'chime'">
              <cpui-option value="chime">Chime</cpui-option>
              <cpui-option value="bell">Bell</cpui-option>
              <cpui-option value="none">None</cpui-option>
            </cpui-combo-row>
          </cpui-preferences-group>
        </cpui-preferences-page>
        <cpui-preferences-page name="accessibility" title="Accessibility" iconName="accessibility-symbolic">
          <cpui-preferences-group title="Seeing">
            <cpui-switch-row title="Reduce motion" />
            <cpui-switch-row title="Large text" />
          </cpui-preferences-group>
        </cpui-preferences-page>
      }
      <ng-template cpuiPreferencesSubpage="templates" title="Note Templates">
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar />
          <cpui-preferences-page>
            <cpui-preferences-group title="Templates">
              <cpui-entry-row title="Progress note" text="S/O/A/P" />
              <cpui-entry-row title="Discharge summary" text="Course, plan, follow-up" />
            </cpui-preferences-group>
          </cpui-preferences-page>
        </cpui-toolbar-view>
      </ng-template>
    </cpui-preferences-dialog>
  `,
})
class PreferencesDialogDemo {
  readonly searchEnabled = input(true);
  readonly width = input(640);
  readonly pages = input(3);
  protected readonly open = signal(true);
  readonly prefs = viewChild.required(CpuiPreferencesDialog);
}

const meta: Meta<PreferencesDialogDemo> = {
  title: 'Dialogs/Preferences Dialog',
  component: PreferencesDialogDemo,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/preferences-dialog`. `cpui-preferences-dialog` (CpuiPreferencesDialog) shows ' +
          '`cpui-preferences-page` children (`name`, `title`, `iconName`) in a dialog: a view switcher in the ' +
          'header bar picks the page, moving to a bottom bar when the dialog is narrower than 110pt a page or ' +
          '400px. `[(open)]`, `title` (default "Preferences"), `[(visiblePageName)]`, `searchEnabled`, ' +
          '`contentWidth` (640), `contentHeight`, `canClose`, `presentation`; outputs `closed`, `closeAttempt`. ' +
          'Search (the button, Ctrl+F, or typing a character) matches row titles and action-row subtitles on ' +
          'every page, rows inside components such as `cpui-appearance-settings` included; each result names ' +
          'its page and group, and activating it shows the page and focuses the row. Subpages are ' +
          '`<ng-template cpuiPreferencesSubpage="tag" title="…">`, opened with `pushSubpage(tag)` and closed ' +
          'with their back button or `popSubpage()`. `addToast()` shows a toast inside the dialog. Harness: ' +
          '`CpuiPreferencesDialogHarness` in `commonpoint-health-coreui/preferences-dialog/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<PreferencesDialogDemo>;

const dialogOpen = async () => {
  await waitFor(() => expect(document.querySelector('.cpui-preferences-dialog .cpui-view-stack-page')).not.toBeNull());
  return document.querySelector('.cpui-dialog-host') as HTMLElement;
};

export const Pages: Story = {};

export const Narrow: Story = {
  args: { width: 400 },
  play: async () => {
    const host = await dialogOpen();
    await waitFor(() => expect(host.querySelector('.cpui-view-switcher-bar:not([hidden])')).not.toBeNull());
  },
};

export const SinglePage: Story = {
  args: { pages: 1, searchEnabled: false },
};

export const Search: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Search' }));
    const field = await waitFor(() => within(host).getByRole('searchbox'));
    await userEvent.type(field, 'res');
    await waitFor(() => expect(host.querySelectorAll('.search-results cpui-action-row').length).toBe(2));
  },
};

export const NoResults: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Search' }));
    const field = await waitFor(() => within(host).getByRole('searchbox'));
    await userEvent.type(field, 'zzz');
    await waitFor(() => expect(host.querySelector('.no-results')).not.toBeNull());
  },
};

export const ResultFocusesRow: Story = {
  tags: ['no-visual'],
  play: async () => {
    const host = await dialogOpen();
    (host.querySelector('.cpui-view-stack-page [role="switch"]') as HTMLElement).focus();
    const primary = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Meta' : 'Control';
    await userEvent.keyboard(`{${primary}>}f{/${primary}}`);
    const field = await waitFor(() => within(host).getByRole('searchbox'));
    await userEvent.type(field, 'reduce');
    await waitFor(() => expect(host.querySelectorAll('.search-results cpui-action-row').length).toBe(1));
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(host.querySelector('.search-results')).toBeNull());
    await waitFor(() => expect(document.activeElement?.closest('cpui-switch-row')?.textContent).toContain('Reduce motion'));
  },
};

export const Subpage: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Note templates' }));
    await waitFor(() => expect(within(host).getByRole('button', { name: 'Back' })).toBeTruthy());
    await waitFor(() => expect(host.querySelector('.cpui-navigation-view.transition-running')).toBeNull());
  },
};
