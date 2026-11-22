// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwOption } from 'adwaita-clinical/dropdown';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwActionRow, AdwComboRow, AdwEntryRow, AdwExpanderRow, AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwAppearanceSettings } from 'adwaita-clinical/settings';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwPreferencesDialog, AdwPreferencesSubpage } from './preferences-dialog';
import { AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';


/** A preferences dialog with three pages, open on render. */
@Component({
  selector: 'adw-preferences-dialog-demo',
  imports: [
    AdwPreferencesDialog,
    AdwPreferencesSubpage,
    AdwPreferencesPage,
    AdwPreferencesGroup,
    AdwActionRow,
    AdwComboRow,
    AdwOption,
    AdwEntryRow,
    AdwExpanderRow,
    AdwSwitchRow,
    AdwAppearanceSettings,
    AdwToolbarView,
    AdwTopBar,
    AdwHeaderBar,
    AdwButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button adw-button (click)="open.set(true)">Preferences</button>
    <adw-preferences-dialog #prefs [(open)]="open" [searchEnabled]="searchEnabled()" [contentWidth]="width()"
                            [contentHeight]="560">
      <adw-preferences-page name="general" title="General" iconName="cogged-wheel-system-symbolic">
        <adw-appearance-settings [rows]="['color-scheme', 'accent', 'density', 'font']" />
        <adw-preferences-group title="Charting" description="How notes and results are entered">
          <adw-switch-row title="Spell checking" subtitle="Underline unknown words in notes" [active]="true" />
          <adw-action-row title="Note templates" activatable (activated)="prefs.pushSubpage('templates')">
            <span class="dimmed" adwRowSuffix>4</span>
          </adw-action-row>
          <adw-expander-row title="Advanced" subtitle="Rarely changed">
            <adw-switch-row title="Show internal identifiers" />
          </adw-expander-row>
        </adw-preferences-group>
      </adw-preferences-page>
      @if (pages() > 1) {
        <adw-preferences-page name="alerts" title="Alerts" iconName="bell-symbolic">
          <adw-preferences-group title="Notifications">
            <adw-switch-row title="Critical results" subtitle="Always shown, even in Do Not Disturb" [active]="true" />
            <adw-switch-row title="Routine results" />
            <adw-combo-row title="Sound" [value]="'chime'">
              <adw-option value="chime">Chime</adw-option>
              <adw-option value="bell">Bell</adw-option>
              <adw-option value="none">None</adw-option>
            </adw-combo-row>
          </adw-preferences-group>
        </adw-preferences-page>
        <adw-preferences-page name="accessibility" title="Accessibility" iconName="accessibility-symbolic">
          <adw-preferences-group title="Seeing">
            <adw-switch-row title="Reduce motion" />
            <adw-switch-row title="Large text" />
          </adw-preferences-group>
        </adw-preferences-page>
      }
      <ng-template adwPreferencesSubpage="templates" title="Note Templates">
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <adw-preferences-page>
            <adw-preferences-group title="Templates">
              <adw-entry-row title="Progress note" text="S/O/A/P" />
              <adw-entry-row title="Discharge summary" text="Course, plan, follow-up" />
            </adw-preferences-group>
          </adw-preferences-page>
        </adw-toolbar-view>
      </ng-template>
    </adw-preferences-dialog>
  `,
})
class PreferencesDialogDemo {
  readonly searchEnabled = input(true);
  readonly width = input(640);
  readonly pages = input(3);
  protected readonly open = signal(true);
  readonly prefs = viewChild.required(AdwPreferencesDialog);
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
          'Import from `adwaita-clinical/preferences-dialog`. `adw-preferences-dialog` (AdwPreferencesDialog) shows ' +
          '`adw-preferences-page` children (`name`, `title`, `iconName`) in a dialog: a view switcher in the ' +
          'header bar picks the page, moving to a bottom bar when the dialog is narrower than 110pt a page or ' +
          '400px. `[(open)]`, `title` (default "Preferences"), `[(visiblePageName)]`, `searchEnabled`, ' +
          '`contentWidth` (640), `contentHeight`, `canClose`, `presentation`; outputs `closed`, `closeAttempt`. ' +
          'Search (the button, Ctrl+F, or typing a character) matches row titles and action-row subtitles on ' +
          'every page, rows inside components such as `adw-appearance-settings` included; each result names ' +
          'its page and group, and activating it shows the page and focuses the row. Subpages are ' +
          '`<ng-template adwPreferencesSubpage="tag" title="…">`, opened with `pushSubpage(tag)` and closed ' +
          'with their back button or `popSubpage()`. `addToast()` shows a toast inside the dialog. Harness: ' +
          '`AdwPreferencesDialogHarness` in `adwaita-clinical/preferences-dialog/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<PreferencesDialogDemo>;

const dialogOpen = async () => {
  await waitFor(() => expect(document.querySelector('.adw-preferences-dialog .adw-view-stack-page')).not.toBeNull());
  return document.querySelector('.adw-dialog-host') as HTMLElement;
};

export const Pages: Story = {};

export const Narrow: Story = {
  args: { width: 400 },
  play: async () => {
    const host = await dialogOpen();
    await waitFor(() => expect(host.querySelector('.adw-view-switcher-bar:not([hidden])')).not.toBeNull());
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
    await waitFor(() => expect(host.querySelectorAll('.search-results adw-action-row').length).toBe(2));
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
    (host.querySelector('.adw-view-stack-page [role="switch"]') as HTMLElement).focus();
    const primary = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Meta' : 'Control';
    await userEvent.keyboard(`{${primary}>}f{/${primary}}`);
    const field = await waitFor(() => within(host).getByRole('searchbox'));
    await userEvent.type(field, 'reduce');
    await waitFor(() => expect(host.querySelectorAll('.search-results adw-action-row').length).toBe(1));
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(host.querySelector('.search-results')).toBeNull());
    await waitFor(() => expect(document.activeElement?.closest('adw-switch-row')?.textContent).toContain('Reduce motion'));
  },
};

export const Subpage: Story = {
  play: async () => {
    const host = await dialogOpen();
    await userEvent.click(within(host).getByRole('button', { name: 'Note templates' }));
    await waitFor(() => expect(within(host).getByRole('button', { name: 'Back' })).toBeTruthy());
    await waitFor(() => expect(host.querySelector('.adw-navigation-view.transition-running')).toBeNull());
  },
};
