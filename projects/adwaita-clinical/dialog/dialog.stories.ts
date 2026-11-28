// SPDX-License-Identifier: LGPL-3.0-or-later
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, type OnInit, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwActionRow, AdwBoxedList, AdwEntryRow, AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwBreakpoint } from 'adwaita-clinical';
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
class DialogDemo implements OnInit {
  readonly presentation = input<DialogPresentation>('auto');
  readonly sheetClass = input<string | undefined>(undefined);
  readonly startOpen = input(true);
  protected readonly open = signal(false);
  ngOnInit(): void {
    this.open.set(this.startOpen());
  }
}

/**
 * A dialog whose content changes size, and that cannot close while there are unsaved changes:
 * `canClose` and `followsContentSize` both change while it is open.
 */
@Component({
  selector: 'adw-dialog-size-demo',
  imports: [AdwDialog, AdwDialogClose, AdwDialogContent, AdwButton, AdwBoxedList, AdwSwitchRow, AdwToolbarView, AdwTopBar, AdwHeaderBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-dialog title="Order Details" [(open)]="open" [canClose]="!unsaved()" [followsContentSize]="follows()"
                (closeAttempt)="attempts.set(attempts() + 1)">
      <ng-template adwDialogContent>
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <div class="size-demo-body" style="display: grid; gap: 18px; padding: 6px 24px 24px">
            <adw-boxed-list>
              <adw-switch-row title="Unsaved changes" subtitle="The dialog cannot close" [(active)]="unsaved" />
              <adw-switch-row title="Show details" [(active)]="details" />
            </adw-boxed-list>
            @if (details()) {
              <p class="details" style="margin: 0; inline-size: 34em; max-inline-size: 100%">
                Enoxaparin 40 mg subcutaneously once daily, starting on the evening of admission, for 14 days
                or until the patient is fully mobile.
              </p>
            }
            @if (attempts()) {
              <p class="attempts" style="margin: 0">Save or discard the changes first.</p>
            }
            <div style="display: flex; gap: 12px; justify-content: end">
              <button adw-button adwDialogClose>Close</button>
            </div>
          </div>
        </adw-toolbar-view>
      </ng-template>
    </adw-dialog>
  `,
})
class DialogSizeDemo {
  readonly follows = input(false);
  protected readonly open = signal(true);
  protected readonly unsaved = signal(false);
  protected readonly details = signal(false);
  protected readonly attempts = signal(0);
}

/**
 * Breakpoints in a dialog follow the dialog's size, not the window's (adw_dialog_add_breakpoint):
 * the two sections sit side by side in a wide dialog and stack below 500px.
 */
@Component({
  selector: 'adw-dialog-breakpoint-demo',
  imports: [AdwDialog, AdwDialogClose, AdwDialogContent, AdwBreakpoint, NgTemplateOutlet, AdwButton, AdwBoxedList, AdwEntryRow, AdwToolbarView, AdwTopBar, AdwHeaderBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-dialog title="New Order" [(open)]="open" [contentWidth]="width()" [contentHeight]="360">
      <ng-template adwDialogContent>
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <div class="breakpoint-demo-body" style="padding: 6px 24px 24px">
            <div *adwBreakpoint="'max-width: 500px'; else wide" class="layout stacked" style="display: grid; gap: 18px">
              <ng-container [ngTemplateOutlet]="sections" />
            </div>
            <ng-template #wide>
              <div class="layout columns" style="display: grid; grid-template-columns: 1fr 1fr; gap: 18px">
                <ng-container [ngTemplateOutlet]="sections" />
              </div>
            </ng-template>
            <ng-template #sections>
              <adw-boxed-list>
                <adw-entry-row title="Medication" text="Amoxicillin" />
                <adw-entry-row title="Dose" text="500 mg" />
              </adw-boxed-list>
              <adw-boxed-list>
                <adw-entry-row title="Route" text="Oral" />
                <adw-entry-row title="Frequency" text="Every 8 hours" />
              </adw-boxed-list>
            </ng-template>
          </div>
        </adw-toolbar-view>
      </ng-template>
    </adw-dialog>
  `,
})
class DialogBreakpointDemo {
  readonly width = input(640);
  protected readonly open = signal(true);
}

const meta: Meta<AdwDialog> = {
  title: 'Overlays/Dialog',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [DialogDemo, DialogSizeDemo, DialogBreakpointDemo, AdwButton, AdwEntry, AdwActionRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dialog`. `AdwDialogService.open(Component | template, options)` returns an ' +
          '`AdwDialogRef` (`close(result)`, `closed`, `closeAttempt`); the content injects `AdwDialogRef` and ' +
          '`ADW_DIALOG_DATA`. Or `<adw-dialog [(open)]>` in a template (lazy content: `ng-template adwDialogContent`). ' +
          'Options (AdwDialog): `title` or `aria-labelledby`, `contentWidth` / `contentHeight`, `canClose` (Escape and ' +
          'the dimming; `ref.canClose` is a signal that can change while open), `followsContentSize` (otherwise a ' +
          'floating dialog keeps the size it opened with: its width stays, its height only grows; `ref.followsContentSize` ' +
          'signal), `presentation` auto | floating | bottom-sheet (auto: a bottom sheet when the window is at most ' +
          '450px wide or 360px high), `focus`, `sheetClass` (`view`, `osd`). `adwDialogClose`, `adwDialogDefault` ' +
          '(Enter in a text field). Modal: focus is trapped and returns when it closes. An `adw-header-bar` in the ' +
          'dialog (usually the top bar of an `adw-toolbar-view`) shows its `title` and a close button (\'Close\'; ' +
          'like Escape, it emits `closeAttempt` when the dialog cannot close; hide it with `showEndTitleButtons` false). ' +
          'As a bottom sheet it closes with a touch swipe down (unless it cannot close). ' +
          'Breakpoints: `adwBreakpoint` directives in the content follow the dialog\'s own size, not the window\'s ' +
          '(adw_dialog_add_breakpoint); only the last matching one applies (`currentBreakpoint` on `adw-dialog` and ' +
          '`AdwDialogRef`), none while closed, and the sheet carries `data-ac-breakpoint`. Give such a dialog ' +
          '`contentWidth` / `contentHeight`: as in libadwaita it has no minimum size. ' +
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
    const drag = async (distance: number, steps: number, ms = 40) => {
      touchAt(title, 'touchstart', left + 4, top + 4);
      for (let i = 1; i <= steps; i++) {
        touchAt(title, 'touchmove', left + 4, top + 4 + (distance * i) / steps);
        await pause(ms);
      }
      return sheet.getBoundingClientRect().top;
    };
    const restTop = sheet.getBoundingClientRect().top;
    // Short and slow: the sheet follows the finger (from where it passed the 16 px threshold), then springs back.
    expect(await drag(height * 0.2, 5, 100)).toBeGreaterThan(restTop + height * 0.05);
    touchAt(title, 'touchend', left + 4, top + 4);
    await waitFor(() => expect(Math.abs(sheet.getBoundingClientRect().top - restTop)).toBeLessThan(1), { timeout: 2000 });
    expect(document.querySelector('.adw-dialog-host')).not.toBeNull();
    // Past half its height: closes.
    await drag(height * 0.6, 6);
    touchAt(title, 'touchend', left + 4, top + 4);
    await waitFor(() => expect(document.querySelector('.adw-dialog-host')).toBeNull(), { timeout: 2000 });
  },
};

async function openSizeDemo(): Promise<{ sheet: HTMLElement; toggle: (title: string) => Promise<void> }> {
  const sheet = await waitFor(() => {
    const el = document.querySelector<HTMLElement>('.adw-dialog-host.floating .adw-dialog-sheet');
    expect(el).not.toBeNull();
    return el!;
  });
  await Promise.all(sheet.getAnimations().map((a) => a.finished));
  await document.fonts.ready;
  await pause(50);
  const toggle = async (title: string) => {
    const row = [...sheet.querySelectorAll<HTMLElement>('.adw-switch-row')].find((r) => r.textContent?.includes(title))!;
    row.querySelector<HTMLElement>('button[role=switch], [role=switch]')!.click();
    await pause(100);
  };
  return { sheet, toggle };
}

/**
 * `canClose` changes while open: with unsaved changes Escape and the close button emit
 * `closeAttempt` instead (adw_dialog_close). The default keeps the size it opened with:
 * new content wraps to the same width and the height grows.
 */
export const CanCloseAndOpeningSize: Story = {
  name: 'Can close and opening size',
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="block-size: 100vh"><adw-dialog-size-demo /></div>` }),
  play: async () => {
    const { sheet, toggle } = await openSizeDemo();
    const width = sheet.offsetWidth;
    const height = sheet.offsetHeight;
    await toggle('Show details');
    expect(sheet.offsetWidth).toBe(width);
    expect(sheet.offsetHeight).toBeGreaterThan(height);
    await toggle('Unsaved changes');
    sheet.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await waitFor(() => expect(sheet.querySelector('.attempts')).not.toBeNull());
    expect(document.querySelector('.adw-dialog-host')).not.toBeNull();
  },
};

/** `followsContentSize`: the dialog grows and shrinks with its content (AdwDialog:follows-content-size). */
export const FollowsContentSize: Story = {
  name: 'Follows content size',
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="block-size: 100vh"><adw-dialog-size-demo [follows]="true" /></div>` }),
  play: async () => {
    const { sheet, toggle } = await openSizeDemo();
    const width = sheet.offsetWidth;
    const height = sheet.offsetHeight;
    await toggle('Show details');
    expect(sheet.offsetWidth).toBeGreaterThan(width);
    await toggle('Show details');
    expect(sheet.offsetWidth).toBe(width);
    expect(sheet.offsetHeight).toBe(height);
  },
};

const openBreakpointDemo = async () => {
  const sheet = await waitFor(() => {
    const el = document.querySelector<HTMLElement>('.adw-dialog-sheet');
    expect(el?.querySelector('.layout')).toBeTruthy();
    return el!;
  });
  return sheet;
};

/** A wide dialog: no breakpoint applies, so the sections sit side by side. */
export const Breakpoints: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh"><adw-dialog-breakpoint-demo /></div>` }),
  play: async () => {
    const sheet = await openBreakpointDemo();
    // The breakpoint follows the sheet's layout width (offsetWidth: the open animation scales it),
    // measured by the container; the sheet is that wide only in a wide window.
    const wide = sheet.offsetWidth > 520;
    await waitFor(() => expect(sheet.querySelector(wide ? '.layout.columns' : '.layout.stacked')).not.toBeNull());
    expect(sheet.getAttribute('data-ac-breakpoint')).toBe(wide ? null : 'max-width: 500px');
  },
};

/**
 * The same dialog at 420px: `max-width: 500px` applies to the dialog, so the sections stack,
 * while the window is wider than that.
 */
export const BreakpointsNarrow: Story = {
  name: 'Breakpoints, narrow dialog',
  render: () => ({ template: `<div class="background" style="block-size: 100vh"><adw-dialog-breakpoint-demo [width]="420" /></div>` }),
  play: async () => {
    const sheet = await openBreakpointDemo();
    await waitFor(() => expect(sheet.getAttribute('data-ac-breakpoint')).toBe('max-width: 500px'));
    expect(sheet.querySelector('.layout.stacked')).not.toBeNull();
    expect(sheet.querySelector('.layout.columns')).toBeNull();
  },
};
