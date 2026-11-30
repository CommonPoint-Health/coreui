// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiShortcutLabel } from './shortcut-label';
import { CpuiShortcutRegistry, CpuiShortcutsDialogService, type ShortcutsSection } from './shortcuts-dialog';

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
  selector: 'cpui-shortcuts-demo',
  imports: [CpuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button cpui-button (click)="open()">Keyboard Shortcuts</button>`,
})
class ShortcutsDemo {
  readonly startOpen = input(true);
  private readonly dialogs = inject(CpuiShortcutsDialogService);
  constructor() {
    afterNextRender(() => this.startOpen() && this.open());
  }
  protected open(): void {
    this.dialogs.open(SECTIONS);
  }
}

@Component({
  selector: 'cpui-shortcuts-bindings-demo',
  imports: [CpuiShortcutLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p>Press a shortcut; Ctrl+? (⌘? on Apple systems) lists them.</p>
    <ul>
      @for (item of items; track item.title) {
        <li>{{ item.title }} <cpui-shortcut-label [accelerator]="item.accelerator" /></li>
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
    const registry = inject(CpuiShortcutRegistry);
    const off = [registry.register({ title: 'Orders', items: this.items }), inject(CpuiShortcutsDialogService).bindAccelerator()];
    inject(DestroyRef).onDestroy(() => off.forEach((f) => f()));
  }
}

const meta: Meta<CpuiShortcutLabel> = {
  title: 'Overlays/Shortcuts',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiShortcutLabel, ShortcutsDemo, BindingsDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/shortcuts`. `cpui-shortcut-label [accelerator]` draws a shortcut in GTK\'s ' +
          'accelerator format as keycaps (`<Primary>` is Ctrl, ⌘ on Apple systems; spaces = alternatives, `...` ' +
          'ranges, `+` sequences, `&` together). `CpuiShortcutRegistry.register(section)` collects the app\'s ' +
          'shortcuts; `CpuiShortcutsDialogService.open()` shows them: section buttons, search, "No Results Found". ' +
          'Items with an `action`, and `CpuiShortcutRegistry.bind(accelerator, handler, { scope, allowInEditable })`, ' +
          'run when pressed (single combinations only; inner scopes first; text fields skipped unless allowed). ' +
          '`provideShortcutsDialog()` makes Ctrl+? (⌘?) open the dialog, as CpuiApplication does.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiShortcutLabel>;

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
          <span>{{ row[0] }}</span><cpui-shortcut-label [accelerator]="row[1]" />
        }
      </div>`,
  }),
};

export const Dialog: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh; padding: 12px"><cpui-shortcuts-demo /></div>` }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><cpui-shortcuts-demo [startOpen]="false" /></div>` }),
};

const press = (key: string, init: KeyboardEventInit = {}) => {
  const apple = /Mac|iPhone|iPad/.test(navigator.platform);
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ctrlKey: !apple, metaKey: apple, ...init }),
  );
};

export const Bindings: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><cpui-shortcuts-bindings-demo /></div>` }),
  play: async ({ canvasElement }) => {
    const last = canvasElement.querySelector('.last')!;
    press('n');
    await waitFor(() => expect(last.textContent).toBe('New order'));
    press('F5', { ctrlKey: false, metaKey: false });
    await waitFor(() => expect(last.textContent).toBe('Refresh'));
    press('?', { shiftKey: true });
    await waitFor(() => expect(document.querySelector('.cpui-shortcuts-dialog')).not.toBeNull());
    (document.querySelector('.cpui-shortcuts-dialog input') as HTMLElement | null)?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
  },
};
