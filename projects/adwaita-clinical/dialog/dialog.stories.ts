// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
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
          'As a bottom sheet it closes with a touch swipe down (unless it cannot close). ' +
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

/** Sends a one-finger touch to `el` (Chromium's TouchEvent). */
function touchAt(el: Element, type: string, x: number, y: number): TouchEvent {
  const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  const event = new TouchEvent(type, {
    bubbles: true,
    cancelable: true,
    touches: type === 'touchend' ? [] : [t],
    changedTouches: [t],
  });
  el.dispatchEvent(event);
  return event;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Swipe down to close (adw-bottom-sheet.c, touch only for dialogs): a short slow drag springs back,
 * a long one closes it. Checked in Chromium with layout.
 */
export const BottomSheetSwipe: Story = {
  name: 'Bottom sheet, swipe to close',
  tags: ['no-visual'],
  render: BottomSheet.render,
  play: async () => {
    const host = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('.adw-dialog-host.bottom-sheet');
      expect(el).not.toBeNull();
      return el!;
    });
    const sheet = host.querySelector<HTMLElement>('.adw-dialog-sheet')!;
    await Promise.all(sheet.getAnimations().map((a) => a.finished)); // the opening slide
    const height = sheet.getBoundingClientRect().height;
    const title = sheet.querySelector('.adw-header-bar .title')!;
    const { left, top } = title.getBoundingClientRect();
    const drag = async (distance: number, steps: number) => {
      touchAt(title, 'touchstart', left + 4, top + 4);
      for (let i = 1; i <= steps; i++) {
        touchAt(title, 'touchmove', left + 4, top + 4 + (distance * i) / steps);
        await pause(40);
      }
      return sheet.getBoundingClientRect().top;
    };
    const restTop = sheet.getBoundingClientRect().top;
    // Short and slow: the sheet follows the finger, then springs back.
    expect(await drag(height * 0.2, 5)).toBeGreaterThan(restTop + height * 0.15);
    touchAt(title, 'touchend', left + 4, top + 4);
    await waitFor(() => expect(Math.abs(sheet.getBoundingClientRect().top - restTop)).toBeLessThan(1), { timeout: 2000 });
    expect(document.querySelector('.adw-dialog-host')).not.toBeNull();
    // Past half its height: closes.
    await drag(height * 0.6, 6);
    touchAt(title, 'touchend', left + 4, top + 4);
    await waitFor(() => expect(document.querySelector('.adw-dialog-host')).toBeNull(), { timeout: 2000 });
  },
};
