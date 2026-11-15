// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwIcon, iconLayers } from './icon';
import { ICON_GLYPHS, ICON_RTL, IconName } from './icons.generated';

const ALL = Object.keys(ICON_GLYPHS) as IconName[];

@Component({
  selector: 'adw-icon-gallery',
  imports: [AdwIcon],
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
            <adw-icon [name]="name" />
            <code class="caption monospace" style="overflow-wrap: anywhere">{{ name }}</code>
          </li>
        }
      </ul>
    </div>
  `,
})
class IconGallery {
  protected readonly total = ALL.length;
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? ALL.filter((n) => n.includes(q)) : ALL;
  });
}

const meta: Meta<AdwIcon> = {
  title: 'Foundations/Icon',
  component: AdwIcon,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwIcon, IconGallery] })],
  parameters: {
    docs: {
      description: {
        component:
          '`<adw-icon name="…">` draws a symbolic icon from the bundled icon font: every icon of the Adwaita ' +
          'icon theme plus the icons libadwaita and GTK widgets draw themselves, under their GTK names. ' +
          'Decorative unless given a `label`. Colour follows `color`; size follows `--ac-icon-size`. ' +
          'Multi-colour parts use `--ac-icon-success-color`, `--ac-icon-warning-color`, ' +
          '`--ac-icon-error-color` and `--ac-icon-accent-color`.',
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

type Story = StoryObj<AdwIcon>;

export const Default: Story = {
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px"><adw-icon [name]="name" [label]="label" /></div>`,
  }),
};

export const Labelled: Story = {
  args: { name: 'dialog-warning-symbolic', label: 'Warning' },
  render: (args) => ({
    props: args,
    template: `<div class="background" style="padding: 16px; display: flex; gap: 8px; align-items: center">
      <adw-icon [name]="name" [label]="label" /> <span>The icon has the accessible name “{{ label }}”.</span>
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
            @for (n of multi; track n) { <adw-icon [name]="n" [label]="n" /> }
          </div>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 8px">Dimmed parts</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            @for (n of dimmed; track n) { <adw-icon [name]="n" [label]="n" /> }
          </div>
        </section>
        <section style="--ac-icon-success-color: var(--purple-3); --ac-icon-error-color: var(--blue-4)">
          <h2 class="heading" style="margin: 0 0 8px">Recoloured with custom properties</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px">
            @for (n of multi.slice(0, 8); track n) { <adw-icon [name]="n" [label]="n" /> }
          </div>
        </section>
      </div>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px; align-items: center">
        <adw-icon name="emblem-system-symbolic" label="16 pixels" />
        <span class="large-icons"><adw-icon name="emblem-system-symbolic" label="32 pixels (.large-icons)" /></span>
        <span style="--ac-icon-size: 64px"><adw-icon name="emblem-system-symbolic" label="64 pixels" /></span>
        <span class="accent"><adw-icon name="emblem-system-symbolic" label="Accent colour" /></span>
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
          @for (n of rtlPairs; track n) { <adw-icon [name]="n" [label]="n" /> }
        </div>
        <div dir="rtl" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
          <span class="caption-heading">RTL</span>
          @for (n of rtlPairs; track n) { <adw-icon [name]="n" [label]="n" /> }
        </div>
      </div>`,
  }),
};

export const Gallery: Story = {
  // Every icon in every mode is a very large screenshot; the other stories
  // cover the modes, this one is for browsing.
  tags: ['no-visual'],
  render: () => ({ template: `<adw-icon-gallery />` }),
};
