// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, input, signal, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwPopover } from 'adwaita-clinical/popover';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwMenuBar, AdwMenuBarItem } from './menu-bar';
import { AdwMenuButton } from './menu-button';
import { AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from './popover-menu';
import { AdwSplitButton } from './split-button';

const IMPORTS = [AdwMenuBar, AdwMenuBarItem, AdwSplitButton, AdwMenuButton, AdwPopoverMenu, AdwMenuItem, AdwMenuSection, AdwPopover, AdwButton, AdwIcon];

/** The widget factory's gear menu (widget-factory.ui gear_menu_model). */
@Component({
  selector: 'adw-gear-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #button adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="gear" primary></button>
    <adw-popover-menu #gear aria-label="Main menu">
      <adw-menu-section>
        <button adw-menu-item>Get Busy</button>
        <button adw-menu-item-check [(checked)]="fullscreen" accel="F11">Fullscreen</button>
        <button adw-menu-item [submenu]="style">Style</button>
        <button adw-menu-item-check [(checked)]="transition">Transition Pages</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item accel="Ctrl+Shift+I" disabled>Inspector</button>
        <button adw-menu-item accel="Ctrl+?">Keyboard Shortcuts</button>
        <button adw-menu-item>About Widget Factory</button>
      </adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #style label="Style">
      <adw-menu-section>
        <button adw-menu-item-radio [checked]="true">Default</button>
        <button adw-menu-item-radio>Dark</button>
        <button adw-menu-item-radio>Highcontrast</button>
        <button adw-menu-item-radio>Highcontrast inverse</button>
      </adw-menu-section>
    </adw-popover-menu>
  `,
})
class GearMenuDemo {
  /** Open on render: `menu`, `submenu`, or nothing. */
  readonly show = input<'menu' | 'submenu' | null>(null);
  protected readonly fullscreen = signal(false);
  protected readonly transition = signal(true);
  private readonly button = viewChild.required(AdwMenuButton);
  constructor() {
    afterNextRender(() => {
      if (!this.show()) return;
      this.button().open('none');
      if (this.show() === 'submenu') {
        setTimeout(() => {
          const item = [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container .adw-menu-item')].find(
            (i) => i.querySelector('.label')?.textContent?.trim() === 'Style',
          );
          item?.click();
        });
      }
    });
  }
}

/** The widget factory's dinner menu: radio and check sections, a submenu. */
@Component({
  selector: 'adw-dinner-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button adw-menu-button label="Dinner" [menu]="dinner"></button>
    <adw-popover-menu #dinner aria-label="Dinner">
      <adw-menu-section>
        <button adw-menu-item-radio [checked]="true">Steak</button>
        <button adw-menu-item-radio>Pizza</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item-check [checked]="true">Wine</button>
        <button adw-menu-item-check>Beer</button>
        <button adw-menu-item-check>Water</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item [submenu]="dessert">Dessert</button>
      </adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #dessert label="Dessert">
      <button adw-menu-item-radio [checked]="true">Brownies</button>
      <button adw-menu-item-radio>Banana Sundae</button>
      <button adw-menu-item-radio>Lemon Bars</button>
    </adw-popover-menu>
  `,
})
class DinnerMenuDemo {
  readonly open = input(false);
  private readonly button = viewChild.required(AdwMenuButton);
  constructor() {
    afterNextRender(() => this.open() && this.button().open('none'));
  }
}

/**
 * Sections shown as rows of icon buttons (GMenu display hints): circular
 * buttons for the colour scheme, as GNOME apps' main menus; inline buttons
 * for zoom and edit.
 */
@Component({
  selector: 'adw-button-rows-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main"></button>
    <adw-popover-menu #main aria-label="Main menu">
      <adw-menu-section displayHint="circular-buttons">
        <button adw-menu-item-radio iconName="sun-with-moon-symbolic" [(checked)]="system">Follow System Style</button>
        <button adw-menu-item-radio iconName="sun-symbolic" [(checked)]="light">Light Style</button>
        <button adw-menu-item-radio iconName="moon-symbolic" [(checked)]="dark">Dark Style</button>
      </adw-menu-section>
      <adw-menu-section label="Zoom" displayHint="inline-buttons">
        <button adw-menu-item iconName="list-remove-symbolic">Zoom Out</button>
        <button adw-menu-item iconName="zoom-fit-symbolic">Reset Zoom</button>
        <button adw-menu-item iconName="list-add-symbolic">Zoom In</button>
      </adw-menu-section>
      <adw-menu-section label="Edit" displayHint="inline-buttons">
        <button adw-menu-item iconName="edit-cut-symbolic">Cut</button>
        <button adw-menu-item iconName="edit-copy-symbolic">Copy</button>
        <button adw-menu-item iconName="edit-paste-symbolic" disabled>Paste</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item-check [(checked)]="grid">Show Grid</button>
        <button adw-menu-item accel="Ctrl+?">Keyboard Shortcuts</button>
        <button adw-menu-item>About Charting</button>
      </adw-menu-section>
    </adw-popover-menu>
  `,
})
class ButtonRowsMenuDemo {
  readonly open = input(false);
  protected readonly system = signal(true);
  protected readonly light = signal(false);
  protected readonly dark = signal(false);
  protected readonly grid = signal(true);
  private readonly button = viewChild.required(AdwMenuButton);
  constructor() {
    afterNextRender(() => this.open() && this.button().open('none'));
  }
}

/** A menu bar with its File menu and Recent submenu open, for screenshots. */
@Component({
  selector: 'adw-menu-bar-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-menu-bar aria-label="Application">
      <button adw-menu-bar-item [menu]="file">File</button>
      <button adw-menu-bar-item [menu]="edit">Edit</button>
      <button adw-menu-bar-item [menu]="view">View</button>
    </adw-menu-bar>
    <adw-popover-menu #file aria-label="File">
      <button adw-menu-item accel="Ctrl+N">New Patient</button>
      <button adw-menu-item [submenu]="recent">Recent</button>
      <adw-menu-section><button adw-menu-item accel="Ctrl+Q">Quit</button></adw-menu-section>
    </adw-popover-menu>
    <adw-popover-menu #recent label="Recent">
      <button adw-menu-item>Ada Lovelace</button>
      <button adw-menu-item>Grace Hopper</button>
    </adw-popover-menu>
    <adw-popover-menu #edit aria-label="Edit"><button adw-menu-item accel="Ctrl+C">Copy</button></adw-popover-menu>
    <adw-popover-menu #view aria-label="View"><button adw-menu-item-check [checked]="true">Sidebar</button></adw-popover-menu>
  `,
})
class MenuBarDemo {
  readonly open = input(false);
  private readonly bar = viewChild.required(AdwMenuBar);
  constructor() {
    afterNextRender(() => {
      if (!this.open()) return;
      const item = document.querySelector<HTMLElement>('.adw-menu-bar-item');
      item?.click();
      setTimeout(() => {
        const recent = [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container .adw-menu-item')].find(
          (i) => i.querySelector('.label')?.textContent?.trim() === 'Recent',
        );
        recent?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      });
      void this.bar;
    });
  }
}

const meta: Meta<AdwMenuButton> = {
  title: 'Overlays/Menu',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...IMPORTS, GearMenuDemo, DinnerMenuDemo, ButtonRowsMenuDemo, MenuBarDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/menu`. `button[adw-menu-button]` (GtkMenuButton; APG Menu Button) opens an ' +
          '`adw-popover-menu` (`[menu]`) or an `adw-popover` (`[popover]`). Inputs: `iconName`, `label`, `direction` ' +
          '(down, up, start, end, none), `alwaysShowArrow`, `primary` (F10), `[(active)]` (GtkMenuButton:active: ' +
          'follows the popup and opens or closes it from code), and the button inputs (`flat`, `circular`, ' +
          '`variant` …). Items: `button[adw-menu-item]` (`a` for links), `button[adw-menu-item-check]`, ' +
          '`button[adw-menu-item-radio]` with `[(checked)]`, `accel`, `disabled` (still focusable), `(activated)`, ' +
          "`[submenu]` (another `adw-popover-menu` with a `label`, which slides in with a back item: GTK's sliding " +
          'submenus). `adw-menu-section` separates and titles groups; radios are exclusive within a section. ' +
          "A section's `displayHint` (`inline-buttons`, `circular-buttons`; GMenu display hints) shows its items as a " +
          "row of icon buttons: give each item an `iconName`; its label stays as the accessible name and the tooltip. " +
          'Keys: arrows, Home / End, typeahead; Up / Down treat a row as one line, Left / Right move along it; ' +
          'Right / Left in and out of submenus; Escape and Tab close. ' +
          'Harnesses: `adwaita-clinical/menu/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwMenuButton>;

export const GearMenu: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 320px 220px"><adw-gear-menu-demo show="menu" /></div>`,
  }),
};

export const Submenu: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 280px 220px"><adw-gear-menu-demo show="submenu" /></div>`,
  }),
};

export const ChecksAndRadios: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 320px 120px"><adw-dinner-menu-demo [open]="true" /></div>`,
  }),
};

export const ButtonSections: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 400px 160px"><adw-button-rows-menu-demo [open]="true" /></div>`,
  }),
};

export const Buttons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 24px">
        <button adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="m"></button>
        <button adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu, flat" flat [menu]="m"></button>
        <button adw-menu-button label="Sort" [menu]="m"></button>
        <button adw-menu-button label="Flat" flat [menu]="m"></button>
        <button adw-menu-button iconName="view-more-symbolic" aria-label="More" alwaysShowArrow [menu]="m"></button>
        <button adw-menu-button aria-label="Options" [menu]="m"></button>
        <button adw-menu-button aria-label="Options, no arrow" direction="none" [menu]="m"></button>
        <button adw-menu-button label="Up" direction="up" [menu]="m"></button>
        <button adw-menu-button iconName="open-menu-symbolic" aria-label="Circular" circular [menu]="m"></button>
        <button adw-menu-button label="Suggested" variant="suggested" [menu]="m"></button>
        <button adw-menu-button label="Disabled" disabled [menu]="m"></button>
        <adw-popover-menu #m aria-label="Options"><button adw-menu-item>Name</button></adw-popover-menu>
      </div>`,
  }),
};

export const SplitButtons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 24px; justify-items: start">
        <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <adw-split-button label="Sign" [menu]="m" />
          <adw-split-button iconName="printer-symbolic" aria-label="Print" [menu]="m" />
          <adw-split-button label="Sign" flat [menu]="m" />
          <adw-split-button iconName="printer-symbolic" aria-label="Print" flat [menu]="m" />
          <adw-split-button label="Sign" variant="suggested" [menu]="m" />
          <adw-split-button label="Discontinue" variant="destructive" [menu]="m" />
          <adw-split-button label="Sign" opaque [menu]="m" />
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <adw-split-button label="Disabled" disabled [menu]="m" />
          <adw-split-button label="Disabled" flat disabled [menu]="m" />
          <adw-split-button label="Disabled" variant="suggested" disabled [menu]="m" />
          <div style="inline-size: 120px"><adw-split-button label="Sign and send to the referring physician" canShrink [menu]="m" style="max-inline-size: 100%" /></div>
        </div>
        <adw-popover-menu #m aria-label="Sign options"><button adw-menu-item>Sign and close</button></adw-popover-menu>
      </div>`,
  }),
};

export const ActiveModel: Story = {
  decorators: [moduleMetadata({ imports: [AdwSwitch] })],
  render: () => ({
    props: { open: signal(false) },
    template: `
      <div class="background" style="display: flex; gap: 18px; align-items: center; padding: 24px 24px 220px">
        <button adw-menu-button label="Encounter actions" [menu]="actions" [(active)]="open"></button>
        <adw-popover-menu #actions aria-label="Encounter actions">
          <button adw-menu-item>Edit note</button>
          <button adw-menu-item>Send to patient portal</button>
          <button adw-menu-item>Schedule follow-up</button>
          <adw-menu-section>
            <button adw-menu-item>Void encounter</button>
          </adw-menu-section>
        </adw-popover-menu>
        <label style="display: flex; gap: 8px; align-items: center">
          <button adw-switch [(active)]="open"></button>
          Open from code
        </label>
        <code class="dimmed">active = {{ open() }}</code>
      </div>`,
  }),
};

export const MenuBar: Story = {
  decorators: [moduleMetadata({ imports: [MenuBarDemo] })],
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 260px"><adw-menu-bar-demo [open]="true" /></div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 12px; padding: 24px; justify-content: center">
        <adw-gear-menu-demo />
        <adw-dinner-menu-demo />
        <button adw-menu-button label="Orders" [menu]="orders"></button>
        <adw-popover-menu #orders aria-label="Orders">
          <adw-menu-section label="New order">
            <button adw-menu-item accel="Ctrl+M">Medication</button>
            <button adw-menu-item>Laboratory</button>
            <button adw-menu-item>Imaging</button>
          </adw-menu-section>
          <adw-menu-section>
            <a adw-menu-item href="#orders">Open order history</a>
          </adw-menu-section>
        </adw-popover-menu>
        <adw-split-button label="Sign" [menu]="orders" />
        <button adw-menu-button iconName="info-outline-symbolic" aria-label="Patient details" [popover]="details"></button>
        <adw-menu-bar-demo />
        <adw-popover #details aria-label="Patient details">
          <div style="display: grid; gap: 6px; padding: 6px">
            <span class="heading">Allergies</span>
            <span class="body">Penicillin, latex</span>
          </div>
        </adw-popover>
      </div>`,
  }),
};
