// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, input, signal, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiPopover } from 'commonpoint-health-coreui/popover';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiMenuBar, CpuiMenuBarItem } from './menu-bar';
import { CpuiMenuButton } from './menu-button';
import { CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from './popover-menu';
import { CpuiSplitButton } from './split-button';

const IMPORTS = [CpuiMenuBar, CpuiMenuBarItem, CpuiSplitButton, CpuiMenuButton, CpuiPopoverMenu, CpuiMenuItem, CpuiMenuSection, CpuiPopover, CpuiButton, CpuiIcon];

/** The widget factory's gear menu (widget-factory.ui gear_menu_model). */
@Component({
  selector: 'cpui-gear-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #button cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="gear" primary></button>
    <cpui-popover-menu #gear aria-label="Main menu">
      <cpui-menu-section>
        <button cpui-menu-item>Get Busy</button>
        <button cpui-menu-item-check [(checked)]="fullscreen" accel="F11">Fullscreen</button>
        <button cpui-menu-item [submenu]="style">Style</button>
        <button cpui-menu-item-check [(checked)]="transition">Transition Pages</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item accel="Ctrl+Shift+I" disabled>Inspector</button>
        <button cpui-menu-item accel="Ctrl+?">Keyboard Shortcuts</button>
        <button cpui-menu-item>About Widget Factory</button>
      </cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #style label="Style">
      <cpui-menu-section>
        <button cpui-menu-item-radio [checked]="true">Default</button>
        <button cpui-menu-item-radio>Dark</button>
        <button cpui-menu-item-radio>Highcontrast</button>
        <button cpui-menu-item-radio>Highcontrast inverse</button>
      </cpui-menu-section>
    </cpui-popover-menu>
  `,
})
class GearMenuDemo {
  /** Open on render: `menu`, `submenu`, or nothing. */
  readonly show = input<'menu' | 'submenu' | null>(null);
  protected readonly fullscreen = signal(false);
  protected readonly transition = signal(true);
  private readonly button = viewChild.required(CpuiMenuButton);
  constructor() {
    afterNextRender(() => {
      if (!this.show()) return;
      this.button().open('none');
      if (this.show() === 'submenu') {
        setTimeout(() => {
          const item = [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container .cpui-menu-item')].find(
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
  selector: 'cpui-dinner-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button cpui-menu-button label="Dinner" [menu]="dinner"></button>
    <cpui-popover-menu #dinner aria-label="Dinner">
      <cpui-menu-section>
        <button cpui-menu-item-radio [checked]="true">Steak</button>
        <button cpui-menu-item-radio>Pizza</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item-check [checked]="true">Wine</button>
        <button cpui-menu-item-check>Beer</button>
        <button cpui-menu-item-check>Water</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item [submenu]="dessert">Dessert</button>
      </cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #dessert label="Dessert">
      <button cpui-menu-item-radio [checked]="true">Brownies</button>
      <button cpui-menu-item-radio>Banana Sundae</button>
      <button cpui-menu-item-radio>Lemon Bars</button>
    </cpui-popover-menu>
  `,
})
class DinnerMenuDemo {
  readonly open = input(false);
  private readonly button = viewChild.required(CpuiMenuButton);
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
  selector: 'cpui-button-rows-menu-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main"></button>
    <cpui-popover-menu #main aria-label="Main menu">
      <cpui-menu-section displayHint="circular-buttons">
        <button cpui-menu-item-radio iconName="sun-with-moon-symbolic" [(checked)]="system">Follow System Style</button>
        <button cpui-menu-item-radio iconName="sun-symbolic" [(checked)]="light">Light Style</button>
        <button cpui-menu-item-radio iconName="moon-symbolic" [(checked)]="dark">Dark Style</button>
      </cpui-menu-section>
      <cpui-menu-section label="Zoom" displayHint="inline-buttons">
        <button cpui-menu-item iconName="list-remove-symbolic">Zoom Out</button>
        <button cpui-menu-item iconName="zoom-fit-symbolic">Reset Zoom</button>
        <button cpui-menu-item iconName="list-add-symbolic">Zoom In</button>
      </cpui-menu-section>
      <cpui-menu-section label="Edit" displayHint="inline-buttons">
        <button cpui-menu-item iconName="edit-cut-symbolic">Cut</button>
        <button cpui-menu-item iconName="edit-copy-symbolic">Copy</button>
        <button cpui-menu-item iconName="edit-paste-symbolic" disabled>Paste</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item-check [(checked)]="grid">Show Grid</button>
        <button cpui-menu-item accel="Ctrl+?">Keyboard Shortcuts</button>
        <button cpui-menu-item>About Charting</button>
      </cpui-menu-section>
    </cpui-popover-menu>
  `,
})
class ButtonRowsMenuDemo {
  readonly open = input(false);
  protected readonly system = signal(true);
  protected readonly light = signal(false);
  protected readonly dark = signal(false);
  protected readonly grid = signal(true);
  private readonly button = viewChild.required(CpuiMenuButton);
  constructor() {
    afterNextRender(() => this.open() && this.button().open('none'));
  }
}

/** A menu bar with its File menu and Recent submenu open, for screenshots. */
@Component({
  selector: 'cpui-menu-bar-demo',
  imports: IMPORTS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-menu-bar aria-label="Application">
      <button cpui-menu-bar-item [menu]="file">File</button>
      <button cpui-menu-bar-item [menu]="edit">Edit</button>
      <button cpui-menu-bar-item [menu]="view">View</button>
    </cpui-menu-bar>
    <cpui-popover-menu #file aria-label="File">
      <button cpui-menu-item accel="Ctrl+N">New Patient</button>
      <button cpui-menu-item [submenu]="recent">Recent</button>
      <cpui-menu-section><button cpui-menu-item accel="Ctrl+Q">Quit</button></cpui-menu-section>
    </cpui-popover-menu>
    <cpui-popover-menu #recent label="Recent">
      <button cpui-menu-item>Ada Lovelace</button>
      <button cpui-menu-item>Grace Hopper</button>
    </cpui-popover-menu>
    <cpui-popover-menu #edit aria-label="Edit"><button cpui-menu-item accel="Ctrl+C">Copy</button></cpui-popover-menu>
    <cpui-popover-menu #view aria-label="View"><button cpui-menu-item-check [checked]="true">Sidebar</button></cpui-popover-menu>
  `,
})
class MenuBarDemo {
  readonly open = input(false);
  private readonly bar = viewChild.required(CpuiMenuBar);
  constructor() {
    afterNextRender(() => {
      if (!this.open()) return;
      const item = document.querySelector<HTMLElement>('.cpui-menu-bar-item');
      item?.click();
      setTimeout(() => {
        const recent = [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container .cpui-menu-item')].find(
          (i) => i.querySelector('.label')?.textContent?.trim() === 'Recent',
        );
        recent?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      });
      void this.bar;
    });
  }
}

const meta: Meta<CpuiMenuButton> = {
  title: 'Overlays/Menu',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...IMPORTS, GearMenuDemo, DinnerMenuDemo, ButtonRowsMenuDemo, MenuBarDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/menu`. `button[cpui-menu-button]` (GtkMenuButton; APG Menu Button) opens an ' +
          '`cpui-popover-menu` (`[menu]`) or an `cpui-popover` (`[popover]`). Inputs: `iconName`, `label`, `direction` ' +
          '(down, up, start, end, none), `alwaysShowArrow`, `primary` (F10), `[(active)]` (GtkMenuButton:active: ' +
          'follows the popup and opens or closes it from code), and the button inputs (`flat`, `circular`, ' +
          '`variant` …). Items: `button[cpui-menu-item]` (`a` for links), `button[cpui-menu-item-check]`, ' +
          '`button[cpui-menu-item-radio]` with `[(checked)]`, `accel`, `disabled` (still focusable), `(activated)`, ' +
          "`[submenu]` (another `cpui-popover-menu` with a `label`, which slides in with a back item: GTK's sliding " +
          'submenus). `cpui-menu-section` separates and titles groups; radios are exclusive within a section. ' +
          "A section's `displayHint` (`inline-buttons`, `circular-buttons`; GMenu display hints) shows its items as a " +
          "row of icon buttons: give each item an `iconName`; its label stays as the accessible name and the tooltip. " +
          'Keys: arrows, Home / End, typeahead; Up / Down treat a row as one line, Left / Right move along it; ' +
          'Right / Left in and out of submenus; Escape and Tab close. ' +
          'Harnesses: `commonpoint-health-coreui/menu/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiMenuButton>;

export const GearMenu: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 320px 220px"><cpui-gear-menu-demo show="menu" /></div>`,
  }),
};

export const Submenu: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 280px 220px"><cpui-gear-menu-demo show="submenu" /></div>`,
  }),
};

export const ChecksAndRadios: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 320px 120px"><cpui-dinner-menu-demo [open]="true" /></div>`,
  }),
};

export const ButtonSections: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 400px 160px"><cpui-button-rows-menu-demo [open]="true" /></div>`,
  }),
};

export const Buttons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 24px">
        <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="m"></button>
        <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu, flat" flat [menu]="m"></button>
        <button cpui-menu-button label="Sort" [menu]="m"></button>
        <button cpui-menu-button label="Flat" flat [menu]="m"></button>
        <button cpui-menu-button iconName="view-more-symbolic" aria-label="More" alwaysShowArrow [menu]="m"></button>
        <button cpui-menu-button aria-label="Options" [menu]="m"></button>
        <button cpui-menu-button aria-label="Options, no arrow" direction="none" [menu]="m"></button>
        <button cpui-menu-button label="Up" direction="up" [menu]="m"></button>
        <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Circular" circular [menu]="m"></button>
        <button cpui-menu-button label="Suggested" variant="suggested" [menu]="m"></button>
        <button cpui-menu-button label="Disabled" disabled [menu]="m"></button>
        <cpui-popover-menu #m aria-label="Options"><button cpui-menu-item>Name</button></cpui-popover-menu>
      </div>`,
  }),
};

export const SplitButtons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 24px; justify-items: start">
        <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <cpui-split-button label="Sign" [menu]="m" />
          <cpui-split-button iconName="printer-symbolic" aria-label="Print" [menu]="m" />
          <cpui-split-button label="Sign" flat [menu]="m" />
          <cpui-split-button iconName="printer-symbolic" aria-label="Print" flat [menu]="m" />
          <cpui-split-button label="Sign" variant="suggested" [menu]="m" />
          <cpui-split-button label="Discontinue" variant="destructive" [menu]="m" />
          <cpui-split-button label="Sign" opaque [menu]="m" />
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <cpui-split-button label="Disabled" disabled [menu]="m" />
          <cpui-split-button label="Disabled" flat disabled [menu]="m" />
          <cpui-split-button label="Disabled" variant="suggested" disabled [menu]="m" />
          <div style="inline-size: 120px"><cpui-split-button label="Sign and send to the referring physician" canShrink [menu]="m" style="max-inline-size: 100%" /></div>
        </div>
        <cpui-popover-menu #m aria-label="Sign options"><button cpui-menu-item>Sign and close</button></cpui-popover-menu>
      </div>`,
  }),
};

export const ActiveModel: Story = {
  decorators: [moduleMetadata({ imports: [CpuiSwitch] })],
  render: () => ({
    props: { open: signal(false) },
    template: `
      <div class="background" style="display: flex; gap: 18px; align-items: center; padding: 24px 24px 220px">
        <button cpui-menu-button label="Encounter actions" [menu]="actions" [(active)]="open"></button>
        <cpui-popover-menu #actions aria-label="Encounter actions">
          <button cpui-menu-item>Edit note</button>
          <button cpui-menu-item>Send to patient portal</button>
          <button cpui-menu-item>Schedule follow-up</button>
          <cpui-menu-section>
            <button cpui-menu-item>Void encounter</button>
          </cpui-menu-section>
        </cpui-popover-menu>
        <label style="display: flex; gap: 8px; align-items: center">
          <button cpui-switch [(active)]="open"></button>
          Open from code
        </label>
        <code class="dimmed">active = {{ open() }}</code>
      </div>`,
  }),
};

export const MenuBar: Story = {
  decorators: [moduleMetadata({ imports: [MenuBarDemo] })],
  render: () => ({
    template: `<div class="background" style="padding: 12px 12px 260px"><cpui-menu-bar-demo [open]="true" /></div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 12px; padding: 24px; justify-content: center">
        <cpui-gear-menu-demo />
        <cpui-dinner-menu-demo />
        <button cpui-menu-button label="Orders" [menu]="orders"></button>
        <cpui-popover-menu #orders aria-label="Orders">
          <cpui-menu-section label="New order">
            <button cpui-menu-item accel="Ctrl+M">Medication</button>
            <button cpui-menu-item>Laboratory</button>
            <button cpui-menu-item>Imaging</button>
          </cpui-menu-section>
          <cpui-menu-section>
            <a cpui-menu-item href="#orders">Open order history</a>
          </cpui-menu-section>
        </cpui-popover-menu>
        <cpui-split-button label="Sign" [menu]="orders" />
        <button cpui-menu-button iconName="info-outline-symbolic" aria-label="Patient details" [popover]="details"></button>
        <cpui-menu-bar-demo />
        <cpui-popover #details aria-label="Patient details">
          <div style="display: grid; gap: 6px; padding: 6px">
            <span class="heading">Allergies</span>
            <span class="body">Penicillin, latex</span>
          </div>
        </cpui-popover>
      </div>`,
  }),
};
