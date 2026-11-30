// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiIcon, iconLayers } from './icon';
import { ICON_ALIASES, ICON_GLYPHS, ICON_RTL, ICON_SIZES, IconName } from './icons.generated';

const ALL = Object.keys(ICON_GLYPHS) as IconName[];
const ICONS = ALL.filter((n) => !ICON_ALIASES[n]);
const ALIASES = Object.entries(ICON_ALIASES) as [IconName, IconName][];

/** The icons redrawn from Cerner's set, plus the new clinical ones. */
const CLINICAL: IconName[] = [
  'allergy-symbolic', 'auto-text-symbolic', 'bed-assigned-symbolic', 'calendar-lookback-symbolic',
  'calendar-recurring-symbolic', 'calendar-refused-symbolic', 'calendar-scheduled-symbolic', 'calendar-shared-symbolic',
  'call-incoming-missed-symbolic', 'call-incoming-symbolic', 'call-outgoing-symbolic', 'checklist-symbolic',
  'confidential-symbolic', 'device-alert-symbolic', 'device-check-symbolic', 'discharge-complete-symbolic',
  'discharge-overdue-symbolic', 'document-edit-symbolic', 'fax-error-symbolic', 'fax-incoming-symbolic',
  'fax-outgoing-symbolic', 'fax-symbolic', 'flowsheet-symbolic', 'folder-stack-symbolic', 'goal-partially-met-symbolic',
  'handoff-symbolic', 'hospital-symbolic', 'implant-symbolic', 'link-broken-symbolic', 'marker-circle-hatched-symbolic',
  'marker-plus-symbolic', 'marker-teardrop-down-symbolic', 'marker-teardrop-symbolic', 'medical-bag-symbolic',
  'medication-interaction-symbolic', 'medication-tablet-filled-symbolic', 'medication-tablet-half-filled-symbolic',
  'medication-tablet-half-symbolic', 'medication-tablet-quarter-filled-symbolic', 'medication-tablet-quarter-symbolic',
  'medication-tablet-symbolic', 'medication-vial-symbolic', 'medications-symbolic', 'monitor-waveform-symbolic',
  'navigate-up-symbolic', 'out-of-network-symbolic', 'pager-symbolic', 'patient-search-symbolic',
  'person-connection-symbolic', 'person-exit-symbolic', 'person-hospital-symbolic', 'pharmacy-reject-symbolic',
  'pharmacy-review-symbolic', 'presence-away-symbolic', 'presence-do-not-disturb-symbolic',
  'presentation-stop-symbolic', 'protocol-symbolic', 'provider-secondary-symbolic', 'provider-symbolic',
  'records-outside-incoming-symbolic', 'records-outside-outgoing-symbolic', 'required-symbolic',
  'result-abnormal-symbolic', 'result-high-symbolic', 'result-low-symbolic', 'result-modified-symbolic',
  'result-positive-symbolic', 'result-unexpected-symbolic', 'results-multiple-abnormal-symbolic',
  'results-multiple-critical-symbolic', 'results-multiple-symbolic', 'results-none-symbolic', 'risk-low-symbolic',
  'row-collapse-symbolic', 'scratch-pad-symbolic', 'separate-symbolic', 'staff-symbolic', 'status-error-symbolic',
  'timer-due-soon-symbolic', 'timer-hold-symbolic', 'timer-overdue-symbolic', 'treemap-symbolic',
];
const LARGE = Object.keys(ICON_SIZES) as IconName[];

@Component({
  selector: 'cpui-icon-gallery',
  imports: [CpuiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="background" style="padding: 16px; display: grid; gap: 12px">
      <label style="display: flex; gap: 8px; align-items: center">
        <span class="heading">Search</span>
        <input type="search" [value]="query()" (input)="query.set($any($event.target).value)" />
        <span class="dimmed">{{ shown().length }} of {{ total }}</span>
      </label>
      <ul style="list-style: none; margin: 0; padding: 0; display: grid; gap: 4px;
                 grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr))">
        @for (name of shown(); track name) {
          <li style="display: flex; gap: 8px; align-items: center; min-inline-size: 0">
            <cpui-icon [name]="name" />
            <code class="caption monospace" style="overflow-wrap: anywhere">{{ name }}</code>
          </li>
        }
      </ul>
    </div>
  `,
})
class IconGallery {
  protected readonly total = ICONS.length;
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? ICONS.filter((n) => n.includes(q)) : ICONS;
  });
}

const meta: Meta<CpuiIcon> = {
  title: 'Foundations/Icon',
  component: CpuiIcon,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiIcon, IconGallery] })],
  parameters: {
    docs: {
      description: {
        component:
          '`<cpui-icon name="…">` draws a symbolic icon from the bundled icon font, built from the Adwaita ' +
          'Clinical icon set (`icons/`): Adwaita-style symbolic icons plus clinical icons redrawn from ' +
          "Cerner's set. The GTK / libadwaita names that widgets use (`window-close-symbolic`, " +
          '`list-add-symbolic`, `cpui-expander-arrow-symbolic`…) are accepted as aliases. ' +
          'Decorative unless given a `label`. Colour follows `color`; size follows `--cpui-icon-size`. ' +
          'Multi-colour parts use `--cpui-icon-success-color`, `--cpui-icon-warning-color`, ' +
          '`--cpui-icon-error-color` and `--cpui-icon-accent-color`.',
      },
    },
  },
  args: { name: 'document-save-symbolic' },
  argTypes: {
    name: { control: 'select', options: ALL },
    label: { control: 'text' },
  },
};
export default meta;

type Story = StoryObj<CpuiIcon>;

export const Default: Story = {
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px"><cpui-icon [name]="name" [label]="label" /></div>`,
  }),
};

export const Labelled: Story = {
  args: { name: 'dialog-warning-symbolic', label: 'Warning' },
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px; display: flex; gap: 8px; align-items: center">
      <cpui-icon [name]="name" [label]="label" /> <span>The icon has the accessible name “{{ label }}”.</span>
    </div>`,
  }),
};

const multi = ALL.filter((n) => iconLayers(n).some((l) => l.part !== 'foreground')).slice(0, 24);
const dimmed = ALL.filter((n) => iconLayers(n).some((l) => l.opacity < 1)).slice(0, 24);

export const MultiColour: Story = {
  render: () => ({
    props: { multi, dimmed },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px">
        <section>
          <h2 class="heading" style="margin: 0 0 8px">Coloured parts</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            @for (n of multi; track n) { <cpui-icon [name]="n" [label]="n" /> }
          </div>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 8px">Dimmed parts</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            @for (n of dimmed; track n) { <cpui-icon [name]="n" [label]="n" /> }
          </div>
        </section>
        <section style="--cpui-icon-success-color: var(--purple-3); --cpui-icon-error-color: var(--blue-4)">
          <h2 class="heading" style="margin: 0 0 8px">Recoloured with custom properties</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            @for (n of multi.slice(0, 8); track n) { <cpui-icon [name]="n" [label]="n" /> }
          </div>
        </section>
      </div>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px; align-items: center">
        <cpui-icon name="cogged-wheel-symbolic" label="16 pixels" />
        <span class="large-icons"><cpui-icon name="cogged-wheel-symbolic" label="32 pixels (.large-icons)" /></span>
        <span style="--cpui-icon-size: 64px"><cpui-icon name="cogged-wheel-symbolic" label="64 pixels" /></span>
        <span class="accent"><cpui-icon name="cogged-wheel-symbolic" label="Accent colour" /></span>
      </div>`,
  }),
};

const rtlPairs = (Object.keys(ICON_RTL) as IconName[]).slice(0, 16);

export const Direction: Story = {
  render: () => ({
    props: { rtlPairs },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 12px">
        <p class="body" style="margin: 0">Icons with an <code>-rtl</code> variant switch with the text direction.</p>
        <div dir="ltr" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <span class="caption-heading">LTR</span>
          @for (n of rtlPairs; track n) { <cpui-icon [name]="n" [label]="n" /> }
        </div>
        <div dir="rtl" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <span class="caption-heading">RTL</span>
          @for (n of rtlPairs; track n) { <cpui-icon [name]="n" [label]="n" /> }
        </div>
      </div>`,
  }),
};

export const Gallery: Story = {
  // Every icon in every mode is a very large screenshot; the other stories
  // cover the modes, this one is for browsing.
  tags: ['no-visual'],
  render: () => ({ template: `<cpui-icon-gallery />` }),
};

export const Clinical: Story = {
  render: () => ({
    props: { clinical: CLINICAL },
    template: `
      <div class="background" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 12px">
        @for (n of clinical; track n) { <cpui-icon [name]="n" [label]="n" /> }
      </div>`,
  }),
};

export const Large: Story = {
  render: () => ({
    props: { large: LARGE },
    template: `
      <div class="background large-icons" style="padding: 16px; display: grid; gap: 12px">
        <p class="body" style="margin: 0">These icons are drawn for 32 px only (<code>ICON_SIZES</code>); use them in 32 px slots.</p>
        <div style="display: flex; flex-wrap: wrap; gap: 16px">
          @for (n of large; track n) { <cpui-icon [name]="n" [label]="n" /> }
        </div>
      </div>`,
  }),
};

/** `.icon-dropshadow` for large icons and `.lowres-icon` for low-resolution ones (libadwaita `_common.scss` L78–93). */
export const Shadows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 32px; align-items: center">
        <cpui-icon name="folder-symbolic" style="--cpui-icon-size: 64px" label="No shadow" />
        <cpui-icon class="icon-dropshadow" name="folder-symbolic" style="--cpui-icon-size: 64px" label="Drop shadow" />
        <cpui-icon class="lowres-icon" name="folder-symbolic" style="--cpui-icon-size: 32px" label="Low-resolution outline" />
      </div>`,
  }),
};

export const Aliases: Story = {
  render: () => ({
    props: { aliases: ALIASES },
    template: `
      <div class="background" style="padding: 16px">
        <ul style="list-style: none; margin: 0; padding: 0; display: grid; gap: 4px;
                   grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr))">
          @for (a of aliases; track a[0]) {
            <li style="display: flex; gap: 8px; align-items: center; min-inline-size: 0">
              <cpui-icon [name]="a[0]" />
              <code class="caption monospace" style="overflow-wrap: anywhere">{{ a[0] }} → {{ a[1] }}</code>
            </li>
          }
        </ul>
      </div>`,
  }),
};
