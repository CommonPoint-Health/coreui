// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwActionRow, AdwBoxedList, AdwEntryRow, AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwDialog, AdwDialogClose, AdwDialogContent, AdwDialogDefault } from './dialog';
import type { DialogPresentation } from './dialog-container';

/** A small form dialog, open on render. */
@Component({
  selector: 'adw-dialog-demo',
  imports: [
    AdwDialog,
    AdwDialogClose,
    AdwDialogContent,
    AdwDialogDefault,
    AdwButton,
    AdwBoxedList,
    AdwEntryRow,
    AdwSwitchRow,
    AdwToolbarView,
    AdwTopBar,
    AdwHeaderBar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button adw-button (click)="open.set(true)">Edit allergy</button>
    <adw-dialog
      title="Edit Allergy"
      [(open)]="open"
      [contentWidth]="420"
      [presentation]="presentation()"
      [sheetClass]="sheetClass()"
    >
      <ng-template adwDialogContent>
        <!-- The header bar shows the dialog's title and close button. -->
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <div style="display: grid; gap: 18px; padding: 6px 24px 24px">
            <adw-boxed-list>
              <adw-entry-row title="Substance" text="Penicillin" />
              <adw-switch-row title="Severe reaction" [active]="true" />
            </adw-boxed-list>
            <div style="display: flex; gap: 12px; justify-content: end">
              <button adw-button adwDialogClose>Cancel</button>
              <button adw-button variant="suggested" adwDialogDefault adwDialogClose="save">Save</button>
            </div>
          </div>
        </adw-toolbar-view>
      </ng-template>
    </adw-dialog>
  `,
})
class DialogDemo {
  readonly presentation = input<DialogPresentation>('auto');
  readonly sheetClass = input<string | undefined>(undefined);
  readonly startOpen = input(true);
  protected readonly open = signal(false);
  ngOnInit(): void {
    this.open.set(this.startOpen());
  }
}

const meta: Meta<AdwDialog> = {
  title: 'Overlays/Dialog',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [DialogDemo, AdwButton, AdwEntry, AdwActionRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dialog`. `AdwDialogService.open(Component | template, options)` returns an ' +
          '`AdwDialogRef` (`close(result)`, `closed`, `closeAttempt`); the content injects `AdwDialogRef` and ' +
          '`ADW_DIALOG_DATA`. Or `<adw-dialog [(open)]>` in a template (lazy content: `ng-template adwDialogContent`). ' +
          'Options (AdwDialog): `title` or `aria-labelledby`, `contentWidth` / `contentHeight`, `canClose` (Escape and ' +
          'the dimming), `presentation` auto | floating | bottom-sheet (auto: a bottom sheet when the window is at most ' +
          '450px wide or 360px high), `focus`, `sheetClass` (`view`, `osd`). `adwDialogClose`, `adwDialogDefault` ' +
          '(Enter in a text field). Modal: focus is trapped and returns when it closes. An `adw-header-bar` in the ' +
          'dialog (usually the top bar of an `adw-toolbar-view`) shows its `title` and a close button (\'Close\'; ' +
          'like Escape, it emits `closeAttempt` when the dialog cannot close; hide it with `showEndTitleButtons` false). ' +
          'Harness: `adwaita-clinical/dialog/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwDialog>;

export const Floating: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh"><adw-dialog-demo /></div>` }),
};

export const BottomSheet: Story = {
  render: () => ({
    template: `<div class="background" style="block-size: 100vh"><adw-dialog-demo presentation="bottom-sheet" /></div>`,
  }),
};

export const ViewStyle: Story = {
  render: () => ({
    template: `<div class="background" style="block-size: 100vh"><adw-dialog-demo sheetClass="view" /></div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `<div class="background" style="padding: 24px"><adw-dialog-demo [startOpen]="false" /></div>`,
  }),
};
