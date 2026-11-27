// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwBreadcrumbs, type AdwBreadcrumb } from './breadcrumbs';

const DEEP: AdwBreadcrumb[] = [
  { label: 'Patients', href: '#patients', icon: 'people-symbolic' },
  { label: 'Alvarez, Rosa', href: '#alvarez' },
  { label: 'Encounters', href: '#encounters' },
  { label: '2026-11-24 office visit' },
];

const meta: Meta<AdwBreadcrumbs> = {
  title: 'Navigation/Breadcrumbs',
  component: AdwBreadcrumbs,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwBreadcrumbs] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/breadcrumbs`. `nav[adw-breadcrumbs]` (pattern: the Nautilus path bar; ' +
          'APG Breadcrumb) takes `items`: `{ label, href?, link?, icon? }`, root first; the last is the current ' +
          'location (`aria-current="page"`). `link` takes router commands or a URL and uses the app’s `Router`. ' +
          'When space runs out, middle locations fold into a "…" menu (oldest first), then the first shows only ' +
          'its icon; the current location never folds. Harness: `adwaita-clinical/breadcrumbs/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBreadcrumbs>;

export const ShortPath: Story = {
  render: () => ({
    props: { items: [{ label: 'Home', href: '#home', icon: 'go-home-symbolic' }, { label: 'Pictures' }] },
    template: `<div class="background" style="padding: 16px"><nav adw-breadcrumbs [items]="items"></nav></div>`,
  }),
};

export const DeepPath: Story = {
  render: () => ({
    props: { items: DEEP },
    template: `<div class="background" style="padding: 16px"><nav adw-breadcrumbs [items]="items"></nav></div>`,
  }),
};

export const Narrow: Story = {
  render: () => ({
    props: { items: DEEP },
    template: `
      <div class="background" style="padding: 16px 16px 160px; display: grid; gap: 12px">
        <div style="max-inline-size: 400px"><nav adw-breadcrumbs [items]="items"></nav></div>
        <div style="max-inline-size: 240px"><nav adw-breadcrumbs [items]="items" aria-label="Breadcrumb (narrowest)"></nav></div>
      </div>`,
  }),
};

export const RightToLeft: Story = {
  render: () => ({
    props: {
      items: [
        { label: 'الرئيسية', href: '#home', icon: 'go-home-symbolic' },
        { label: 'المرضى', href: '#patients' },
        { label: 'الزيارات' },
      ],
    },
    template: `<div class="background" dir="rtl" lang="ar" style="padding: 16px"><nav adw-breadcrumbs [items]="items" aria-label="مسار التنقل"></nav></div>`,
  }),
};
