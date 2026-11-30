// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiBanner } from './banner';

const meta: Meta<CpuiBanner> = {
  title: 'Containers/Banner',
  component: CpuiBanner,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiBanner, CpuiButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/banner`. `cpui-banner` (CpuiBanner): `title`, `buttonLabel`, ' +
          '`buttonStyle` (default | suggested), `revealed` (slides in), `buttonClicked`, `variant` ' +
          '(success | warning | error | urgent | critical, decision 0068: tinted with the status colour, with an ' +
          'icon read before the title). `--banner-color` recolours it. Harness: `commonpoint-health-coreui/banner/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiBanner>;

export const Banners: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding-block: 16px">
        <cpui-banner revealed title="Viewing a read-only copy of this chart" />
        <cpui-banner revealed title="This chart is open in another session" buttonLabel="Take Over" />
        <cpui-banner revealed title="Results are available for review" buttonLabel="Review" buttonStyle="suggested" />
        <div style="max-inline-size: 360px">
          <cpui-banner revealed buttonLabel="Reconnect"
                      title="The connection to the server was lost. Changes are kept on this device until it is back." />
        </div>
      </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding-block: 16px">
        <cpui-banner revealed variant="success" title="All results for this encounter are signed" />
        <cpui-banner revealed variant="warning" title="This chart is open in another session" buttonLabel="Take Over" />
        <cpui-banner revealed variant="error" title="Connection lost; changes are saved on this device" buttonLabel="Retry" />
        <cpui-banner revealed variant="urgent" title="Sepsis screen positive: reassess within 1 hour" buttonLabel="Open" />
        <cpui-banner revealed variant="critical" title="Critical result: potassium 6.8 mmol/L" buttonLabel="View"
                    buttonStyle="suggested" />
      </div>`,
  }),
};

export const Reveal: Story = {
  render: () => ({
    props: { shown: true },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding-block: 16px; justify-items: start">
        <button cpui-button style="margin-inline: 16px" (click)="shown = !shown">{{ shown ? 'Hide' : 'Show' }} Banner</button>
        <cpui-banner style="justify-self: stretch" [revealed]="shown" title="Chart updated by another user"
                    buttonLabel="Reload" (buttonClicked)="shown = false" />
        <p class="body" style="margin-inline: 16px">Content below the banner.</p>
      </div>`,
  }),
};
