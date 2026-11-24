// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwFlowBox, AdwFlowBoxChild } from './flow-box';

const page = 'padding: 16px; display: grid; gap: 24px';
const label = 'class="heading" style="margin: 0 0 6px"';
const chip = 'display: inline-flex; gap: 6px; align-items: center; padding: 4px 6px';

const meta: Meta<AdwFlowBox> = {
  title: 'Containers/Flow box',
  component: AdwFlowBox,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwFlowBox, AdwFlowBoxChild, AdwButton, AdwIcon] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/layout`. `adw-flow-box` (GtkFlowBox) wraps `adw-flow-box-child` ' +
          'children in lines: natural widths with flex-wrap, or equal columns with `homogeneous` (the look ' +
          'of GtkGridView). `minChildrenPerLine` / `maxChildrenPerLine` (0 / 7), `columnSpacing` / ' +
          '`rowSpacing` (px). `selectionMode` none (a `list`; `activatable` children emit `activated`) or ' +
          'single / browse / multiple (an APG listbox, `[(value)]`, Angular forms; a click also activates unless `activateOnSingleClick` is off, then a double click does). Arrow keys move in two ' +
          'dimensions. Harnesses: `adwaita-clinical/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwFlowBox>;

const tests = ['CBC', 'BMP', 'Lipid panel', 'HbA1c', 'TSH', 'Urinalysis', 'Troponin', 'INR', 'CRP', 'Ferritin'];

export const Wrapping: Story = {
  render: () => ({
    props: { tests },
    template: `
      <div class="background" style="${page}">
        <div style="max-inline-size: 420px">
          <h2 ${label}>Natural widths</h2>
          <adw-flow-box [columnSpacing]="6" [rowSpacing]="6" aria-label="Ordered tests">
            @for (t of tests; track t) {
              <adw-flow-box-child><span class="card" style="${chip}">{{ t }}</span></adw-flow-box-child>
            }
          </adw-flow-box>
        </div>
        <div style="max-inline-size: 420px">
          <h2 ${label}>Homogeneous, at most 4 per line</h2>
          <adw-flow-box homogeneous [maxChildrenPerLine]="4" [columnSpacing]="6" [rowSpacing]="6" aria-label="Tests">
            @for (t of tests; track t) {
              <adw-flow-box-child><span class="card" style="${chip}; display: flex">{{ t }}</span></adw-flow-box-child>
            }
          </adw-flow-box>
        </div>
      </div>`,
  }),
};

/** `.navigation-sidebar` on a flow box: sidebar children (8px padding, menu radius) in a 3px frame. */
export const NavigationSidebar: Story = {
  render: () => ({
    props: { tests: tests.slice(0, 6) },
    template: `
      <div class="background" style="${page}">
        <div style="max-inline-size: 360px">
          <adw-flow-box class="navigation-sidebar" homogeneous [maxChildrenPerLine]="3" selectionMode="single"
                        value="BMP" aria-label="Panels">
            @for (t of tests; track t) {
              <adw-flow-box-child [value]="t">{{ t }}</adw-flow-box-child>
            }
          </adw-flow-box>
        </div>
      </div>`,
  }),
};

export const Selection: Story = {
  render: () => ({
    props: { beds: ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'], bed: '2B', picks: ['1A', '3B'] },
    template: `
      <div class="background" style="${page}">
        <div style="max-inline-size: 360px">
          <h2 ${label} id="fb-bed">Single</h2>
          <adw-flow-box homogeneous selectionMode="single" [(value)]="bed" aria-labelledby="fb-bed">
            @for (b of beds; track b) {
              <adw-flow-box-child [value]="b">
                <span style="display: grid; justify-items: center; gap: 3px; padding: 6px">
                  <adw-icon name="heart-symbolic" />{{ b }}
                </span>
              </adw-flow-box-child>
            }
          </adw-flow-box>
        </div>
        <div style="max-inline-size: 360px">
          <h2 ${label} id="fb-multi">Multiple</h2>
          <adw-flow-box selectionMode="multiple" [(value)]="picks" [columnSpacing]="6" aria-labelledby="fb-multi">
            @for (b of beds; track b) {
              <adw-flow-box-child [value]="b"><span style="padding: 6px; display: block">Bed {{ b }}</span></adw-flow-box-child>
            }
          </adw-flow-box>
        </div>
      </div>`,
  }),
};

/** Up / Down by layout: checked in Chromium (the unit tests have no layout). */
export const Keyboard: Story = {
  tags: ['no-visual'],
  render: () => ({
    props: { items: [1, 2, 3, 4, 5], value: 1 },
    template: `
      <div class="background" style="padding: 16px">
        <adw-flow-box homogeneous [maxChildrenPerLine]="3" selectionMode="single" [(value)]="value"
                      style="inline-size: 300px" aria-label="Keyboard">
          @for (i of items; track i) {
            <adw-flow-box-child [value]="i"><span style="display: block; padding: 6px">Item {{ i }}</span></adw-flow-box-child>
          }
        </adw-flow-box>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const children = [...canvasElement.querySelectorAll<HTMLElement>('adw-flow-box-child')];
    const press = (el: HTMLElement, key: string) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    // [1 2 3] / [4 5]: Down from 2 goes to 5 (nearest centre), Up from 4 to 1.
    children[1]!.focus();
    press(children[1]!, 'ArrowDown');
    await expect(document.activeElement).toBe(children[4]);
    children[3]!.focus();
    press(children[3]!, 'ArrowUp');
    await expect(document.activeElement).toBe(children[0]);
    press(children[0]!, 'ArrowUp');
    await expect(document.activeElement).toBe(children[0]);
  },
};
