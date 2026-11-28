// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwBanner } from './banner';

const meta: Meta<AdwBanner> = {
  title: 'Containers/Banner',
  component: AdwBanner,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwBanner, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/banner`. `adw-banner` (AdwBanner): `title`, `buttonLabel`, ' +
          '`buttonStyle` (default | suggested), `revealed` (slides in), `buttonClicked`, `variant` ' +
          '(success | warning | error | urgent | critical, decision 0068: tinted with the status colour, with an ' +
          'icon read before the title). `--banner-color` recolours it. Harness: `adwaita-clinical/banner/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBanner>;

export const Banners: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding-block: 16px">
        <adw-banner revealed title="Viewing a read-only copy of this chart" />
        <adw-banner revealed title="This chart is open in another session" buttonLabel="Take Over" />
        <adw-banner revealed title="Results are available for review" buttonLabel="Review" buttonStyle="suggested" />
        <div style="max-inline-size: 360px">
          <adw-banner revealed buttonLabel="Reconnect"
                      title="The connection to the server was lost. Changes are kept on this device until it is back." />
        </div>
      </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding-block: 16px">
        <adw-banner revealed variant="success" title="All results for this encounter are signed" />
        <adw-banner revealed variant="warning" title="This chart is open in another session" buttonLabel="Take Over" />
        <adw-banner revealed variant="error" title="Connection lost; changes are saved on this device" buttonLabel="Retry" />
        <adw-banner revealed variant="urgent" title="Sepsis screen positive: reassess within 1 hour" buttonLabel="Open" />
        <adw-banner revealed variant="critical" title="Critical result: potassium 6.8 mmol/L" buttonLabel="View"
                    buttonStyle="suggested" />
      </div>`,
  }),
};

export const Reveal: Story = {
  render: () => ({
    props: { shown: true },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding-block: 16px; justify-items: start">
        <button adw-button style="margin-inline: 16px" (click)="shown = !shown">{{ shown ? 'Hide' : 'Show' }} Banner</button>
        <adw-banner style="justify-self: stretch" [revealed]="shown" title="Chart updated by another user"
                    buttonLabel="Reload" (buttonClicked)="shown = false" />
        <p class="body" style="margin-inline: 16px">Content below the banner.</p>
      </div>`,
  }),
};
