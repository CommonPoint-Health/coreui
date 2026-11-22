// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwShortcutLabel } from './shortcut-label';
import { AdwShortcutRegistry, AdwShortcutsDialogService, type ShortcutsSection } from './shortcuts-dialog';

const SECTIONS: ShortcutsSection[] = [
  {
    title: 'General',
    items: [
      { title: 'Keyboard shortcuts', accelerator: '<Primary>question' },
      { title: 'Search', accelerator: '<Primary>f' },
      { title: 'Main menu', accelerator: 'F10' },
    ],
  },
  {
    title: 'Orders',
    items: [
      { title: 'New order', accelerator: '<Primary>n', subtitle: 'Opens the order form for the current patient' },
      { title: 'Sign', accelerator: '<Primary>Return' },
      { title: 'Switch tabs', accelerator: '<Alt>1...9' },
    ],
  },
];

@Component({
  selector: 'adw-shortcuts-demo',
  imports: [AdwButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button adw-button (click)="open()">Keyboard Shortcuts</button>`,
})
class ShortcutsDemo {
  readonly startOpen = input(true);
  private readonly dialogs = inject(AdwShortcutsDialogService);
  constructor() {
    afterNextRender(() => this.startOpen() && this.open());
  }
  protected open(): void {
    this.dialogs.open(SECTIONS);
  }
}

@Component({
  selector: 'adw-shortcuts-bindings-demo',
  imports: [AdwShortcutLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p>Press a shortcut; Ctrl+? (⌘? on Apple systems) lists them.</p>
    <ul>
      @for (item of items; track item.title) {
        <li>{{ item.title }} <adw-shortcut-label [accelerator]="item.accelerator" /></li>
      }
    </ul>
    <p class="last" role="status">{{ last() }}</p>
  `,
})
class BindingsDemo {
  protected readonly last = signal('Nothing pressed yet');
  protected readonly items = [
    { title: 'New order', accelerator: '<Primary>n', action: () => this.last.set('New order') },
    { title: 'Sign', accelerator: '<Primary>Return', action: () => this.last.set('Sign') },
    { title: 'Refresh', accelerator: 'F5 <Primary>r', action: () => this.last.set('Refresh') },
  ];
  constructor() {
    const registry = inject(AdwShortcutRegistry);
    const off = [registry.register({ title: 'Orders', items: this.items }), inject(AdwShortcutsDialogService).bindAccelerator()];
    inject(DestroyRef).onDestroy(() => off.forEach((f) => f()));
  }
}

const meta: Meta<AdwShortcutLabel> = {
  title: 'Overlays/Shortcuts',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwShortcutLabel, ShortcutsDemo, BindingsDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/shortcuts`. `adw-shortcut-label [accelerator]` draws a shortcut in GTK\'s ' +
          'accelerator format as keycaps (`<Primary>` is Ctrl, ⌘ on Apple systems; spaces = alternatives, `...` ' +
          'ranges, `+` sequences, `&` together). `AdwShortcutRegistry.register(section)` collects the app\'s ' +
          'shortcuts; `AdwShortcutsDialogService.open()` shows them: section buttons, search, "No Results Found". ' +
          'Items with an `action`, and `AdwShortcutRegistry.bind(accelerator, handler, { scope, allowInEditable })`, ' +
          'run when pressed (single combinations only; inner scopes first; text fields skipped unless allowed). ' +
          '`provideShortcutsDialog()` makes Ctrl+? (⌘?) open the dialog, as AdwApplication does.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwShortcutLabel>;

export const Labels: Story = {
  render: () => ({
    // Accelerators as props: "<…>" inside a template attribute confuses the runtime template compiler.
    props: {
      rows: [
        ['Single', '<Control><Shift>n'],
        ['Alternatives', '<Shift>Tab Tab'],
        ['Range', '<Alt>1...9'],
        ['Sequence', '<Control>x+<Control>s'],
        ['Arrows', '<Alt>Left <Alt>Right'],
        ['None', ''],
      ],
    },
    template: `
      <div class="background" style="display: grid; grid-template-columns: max-content max-content; gap: 12px 24px; align-items: center; padding: 24px">
        @for (row of rows; track row[0]) {
          <span>{{ row[0] }}</span><adw-shortcut-label [accelerator]="row[1]" />
        }
      </div>`,
  }),
};

export const Dialog: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh; padding: 12px"><adw-shortcuts-demo /></div>` }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><adw-shortcuts-demo [startOpen]="false" /></div>` }),
};

const press = (key: string, init: KeyboardEventInit = {}) => {
  const apple = /Mac|iPhone|iPad/.test(navigator.platform);
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ctrlKey: !apple, metaKey: apple, ...init }),
  );
};

export const Bindings: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><adw-shortcuts-bindings-demo /></div>` }),
  play: async ({ canvasElement }) => {
    const last = canvasElement.querySelector('.last')!;
    press('n');
    await waitFor(() => expect(last.textContent).toBe('New order'));
    press('F5', { ctrlKey: false, metaKey: false });
    await waitFor(() => expect(last.textContent).toBe('Refresh'));
    press('?', { shiftKey: true });
    await waitFor(() => expect(document.querySelector('.adw-shortcuts-dialog')).not.toBeNull());
    (document.querySelector('.adw-shortcuts-dialog input') as HTMLElement | null)?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
  },
};
