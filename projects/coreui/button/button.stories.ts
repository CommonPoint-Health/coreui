// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiLinked } from 'commonpoint-health-coreui/linked';
import { CpuiButton, CpuiToggleButton } from './button';
import { CpuiButtonContent } from './button-content';

const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';
const grid = 'padding: 16px; display: grid; gap: 16px';

const meta: Meta<CpuiButton> = {
  title: 'Controls/Button',
  component: CpuiButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiButton, CpuiToggleButton, CpuiButtonContent, CpuiIcon, CpuiLinked] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/button`. `button[cpui-button]` and `a[cpui-button]` keep the native ' +
          'element and its semantics; `button[cpui-toggle-button]` adds `aria-pressed` (`[(active)]` or Angular ' +
          'forms). Inputs set the libadwaita style classes, which stay usable as styling hooks: ' +
          '`variant` (`default`, `suggested` → `.suggested-action`, `destructive` → `.destructive-action`), ' +
          '`flat`, `pill`, `circular`, `raised`, `osd`, `opaque`, `disabled`, `type` (defaults to `button`). ' +
          '`.text-button`, `.image-button` and `.image-text-button` follow the content: a lone `<cpui-icon>`, ' +
          'or `<cpui-button-content iconName label [canShrink]>`. Icon-only buttons need an `aria-label`. ' +
          'Harnesses: `commonpoint-health-coreui/button/testing`.',
      },
    },
  },
  args: { variant: 'default', flat: false, pill: false, circular: false, osd: false, opaque: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'suggested', 'destructive'] },
  },
};
export default meta;

type Story = StoryObj<CpuiButton>;

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px">
      <button cpui-button [variant]="variant" [flat]="flat" [pill]="pill" [circular]="circular"
              [osd]="osd" [opaque]="opaque" [disabled]="disabled">Button</button>
    </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button cpui-button>Default</button>
          <button cpui-button variant="suggested">Suggested</button>
          <button cpui-button variant="destructive">Destructive</button>
          <button cpui-button opaque>Opaque</button>
          <button cpui-button flat>Flat</button>
          <button cpui-button flat variant="destructive">Flat destructive</button>
        </div>
        <div style="${row}">
          <button cpui-button pill>Pill</button>
          <button cpui-button pill variant="suggested">Suggested pill</button>
          <button cpui-button circular aria-label="Add"><cpui-icon name="list-add-symbolic" /></button>
          <button cpui-button circular variant="suggested" aria-label="Send"><cpui-icon name="mail-send-symbolic" /></button>
          <button cpui-button circular flat aria-label="Search"><cpui-icon name="system-search-symbolic" /></button>
        </div>
        <div style="${row}; padding: 16px; border-radius: 12px; background: var(--blue-5)">
          <button cpui-button osd aria-label="Previous"><cpui-icon name="go-previous-symbolic" /></button>
          <button cpui-button osd circular aria-label="Play"><cpui-icon name="media-playback-start-symbolic" /></button>
          <button cpui-button osd aria-label="Next"><cpui-icon name="go-next-symbolic" /></button>
        </div>
      </div>`,
  }),
};

export const Content: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button cpui-button>Text</button>
          <button cpui-button aria-label="Open menu"><cpui-icon name="open-menu-symbolic" /></button>
          <button cpui-button><cpui-button-content iconName="document-open-symbolic" label="Open" /></button>
          <button cpui-button variant="suggested"><cpui-button-content iconName="document-save-symbolic" label="Save" /></button>
          <button cpui-button flat><cpui-button-content iconName="edit-copy-symbolic" label="Copy" /></button>
          <a cpui-button href="#help"><cpui-button-content iconName="help-symbolic" label="Help (link)" /></a>
        </div>
        <div style="inline-size: 10rem">
          <button cpui-button style="inline-size: 100%">
            <cpui-button-content iconName="document-open-symbolic" label="Open the patient's last discharge summary" canShrink />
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
            <button cpui-button [variant]="$any(v)">Enabled</button>
            <button cpui-button [variant]="$any(v)" disabled>Disabled</button>
            <button cpui-button [variant]="$any(v)" flat>Flat</button>
            <button cpui-button [variant]="$any(v)" flat disabled>Flat disabled</button>
          </div>
        }
        <div style="${row}">
          <a cpui-button href="#a">Link</a>
          <a cpui-button href="#a" disabled>Disabled link</a>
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
          <button cpui-toggle-button [(active)]="bold" aria-label="Bold"><cpui-icon name="text-bold-symbolic" /></button>
          <button cpui-toggle-button [(active)]="italic" aria-label="Italic"><cpui-icon name="text-italic-symbolic" /></button>
          <button cpui-toggle-button [active]="true">Pressed</button>
          <button cpui-toggle-button [active]="true" disabled>Pressed, disabled</button>
          <button cpui-toggle-button>Not pressed</button>
        </div>
        <div style="${row}">
          <button cpui-toggle-button flat [active]="true">Flat pressed</button>
          <button cpui-toggle-button flat>Flat</button>
          <button cpui-toggle-button osd [active]="true" aria-label="Grid view"><cpui-icon name="view-grid-symbolic" /></button>
        </div>
      </div>`,
  }),
};

export const Linked: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div cpuiLinked role="group" aria-label="View">
          <button cpui-toggle-button [active]="true" aria-label="Grid"><cpui-icon name="view-grid-symbolic" /></button>
          <button cpui-toggle-button aria-label="List"><cpui-icon name="view-list-symbolic" /></button>
        </div>
        <div cpuiLinked role="group" aria-label="Navigation">
          <button cpui-button aria-label="Back"><cpui-icon name="go-previous-symbolic" /></button>
          <button cpui-button>Today</button>
          <button cpui-button aria-label="Forward"><cpui-icon name="go-next-symbolic" /></button>
        </div>
        <div cpuiLinked orientation="vertical" role="group" aria-label="Actions" style="inline-size: max-content">
          <button cpui-button>Copy</button>
          <button cpui-button>Move</button>
          <button cpui-button variant="destructive">Delete</button>
        </div>
      </div>`,
  }),
};
