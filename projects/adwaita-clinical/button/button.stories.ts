// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwLinked } from 'adwaita-clinical/linked';
import { AdwButton, AdwToggleButton } from './button';
import { AdwButtonContent } from './button-content';

const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';
const grid = 'padding: 16px; display: grid; gap: 16px';

const meta: Meta<AdwButton> = {
  title: 'Controls/Button',
  component: AdwButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwButton, AdwToggleButton, AdwButtonContent, AdwIcon, AdwLinked] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/button`. `button[adw-button]` and `a[adw-button]` keep the native ' +
          'element and its semantics; `button[adw-toggle-button]` adds `aria-pressed` (`[(active)]` or Angular ' +
          'forms). Inputs set the libadwaita style classes, which stay usable as styling hooks: ' +
          '`variant` (`default`, `suggested` → `.suggested-action`, `destructive` → `.destructive-action`), ' +
          '`flat`, `pill`, `circular`, `raised`, `osd`, `opaque`, `disabled`, `type` (defaults to `button`). ' +
          '`.text-button`, `.image-button` and `.image-text-button` follow the content: a lone `<adw-icon>`, ' +
          'or `<adw-button-content iconName label [canShrink]>`. Icon-only buttons need an `aria-label`. ' +
          'Harnesses: `adwaita-clinical/button/testing`.',
      },
    },
  },
  args: { variant: 'default', flat: false, pill: false, circular: false, osd: false, opaque: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'suggested', 'destructive'] },
  },
};
export default meta;

type Story = StoryObj<AdwButton>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px">
      <button adw-button [variant]="variant" [flat]="flat" [pill]="pill" [circular]="circular"
              [osd]="osd" [opaque]="opaque" [disabled]="disabled">Button</button>
    </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-button>Default</button>
          <button adw-button variant="suggested">Suggested</button>
          <button adw-button variant="destructive">Destructive</button>
          <button adw-button opaque>Opaque</button>
          <button adw-button flat>Flat</button>
          <button adw-button flat variant="destructive">Flat destructive</button>
        </div>
        <div style="${row}">
          <button adw-button pill>Pill</button>
          <button adw-button pill variant="suggested">Suggested pill</button>
          <button adw-button circular aria-label="Add"><adw-icon name="list-add-symbolic" /></button>
          <button adw-button circular variant="suggested" aria-label="Send"><adw-icon name="mail-send-symbolic" /></button>
          <button adw-button circular flat aria-label="Search"><adw-icon name="system-search-symbolic" /></button>
        </div>
        <div style="${row}; padding: 16px; border-radius: 12px; background: var(--blue-5)">
          <button adw-button osd aria-label="Previous"><adw-icon name="go-previous-symbolic" /></button>
          <button adw-button osd circular aria-label="Play"><adw-icon name="media-playback-start-symbolic" /></button>
          <button adw-button osd aria-label="Next"><adw-icon name="go-next-symbolic" /></button>
        </div>
      </div>`,
  }),
};

export const Content: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-button>Text</button>
          <button adw-button aria-label="Open menu"><adw-icon name="open-menu-symbolic" /></button>
          <button adw-button><adw-button-content iconName="document-open-symbolic" label="Open" /></button>
          <button adw-button variant="suggested"><adw-button-content iconName="document-save-symbolic" label="Save" /></button>
          <button adw-button flat><adw-button-content iconName="edit-copy-symbolic" label="Copy" /></button>
          <a adw-button href="#help"><adw-button-content iconName="help-symbolic" label="Help (link)" /></a>
        </div>
        <div style="inline-size: 10rem">
          <button adw-button style="inline-size: 100%">
            <adw-button-content iconName="document-open-symbolic" label="Open the patient's last discharge summary" canShrink />
          </button>
        </div>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        @for (v of ['default', 'suggested', 'destructive']; track v) {
          <div style="${row}">
            <button adw-button [variant]="$any(v)">Enabled</button>
            <button adw-button [variant]="$any(v)" disabled>Disabled</button>
            <button adw-button [variant]="$any(v)" flat>Flat</button>
            <button adw-button [variant]="$any(v)" flat disabled>Flat disabled</button>
          </div>
        }
        <div style="${row}">
          <a adw-button href="#a">Link</a>
          <a adw-button href="#a" disabled>Disabled link</a>
        </div>
      </div>`,
  }),
};

export const Toggle: Story = {
  render: () => ({
    props: { bold: true, italic: false },
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-toggle-button [(active)]="bold" aria-label="Bold"><adw-icon name="text-bold-symbolic" /></button>
          <button adw-toggle-button [(active)]="italic" aria-label="Italic"><adw-icon name="text-italic-symbolic" /></button>
          <button adw-toggle-button [active]="true">Pressed</button>
          <button adw-toggle-button [active]="true" disabled>Pressed, disabled</button>
          <button adw-toggle-button>Not pressed</button>
        </div>
        <div style="${row}">
          <button adw-toggle-button flat [active]="true">Flat pressed</button>
          <button adw-toggle-button flat>Flat</button>
          <button adw-toggle-button osd [active]="true" aria-label="Grid view"><adw-icon name="view-grid-symbolic" /></button>
        </div>
      </div>`,
  }),
};

export const Linked: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div adwLinked role="group" aria-label="View">
          <button adw-toggle-button [active]="true" aria-label="Grid"><adw-icon name="view-grid-symbolic" /></button>
          <button adw-toggle-button aria-label="List"><adw-icon name="view-list-symbolic" /></button>
        </div>
        <div adwLinked role="group" aria-label="Navigation">
          <button adw-button aria-label="Back"><adw-icon name="go-previous-symbolic" /></button>
          <button adw-button>Today</button>
          <button adw-button aria-label="Forward"><adw-icon name="go-next-symbolic" /></button>
        </div>
        <div adwLinked orientation="vertical" role="group" aria-label="Actions" style="inline-size: max-content">
          <button adw-button>Copy</button>
          <button adw-button>Move</button>
          <button adw-button variant="destructive">Delete</button>
        </div>
      </div>`,
  }),
};
