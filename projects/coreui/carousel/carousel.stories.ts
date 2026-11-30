// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiCarousel } from './carousel';
import { CpuiCarouselIndicatorDots, CpuiCarouselIndicatorLines } from './carousel-indicators';

const meta: Meta<CpuiCarousel> = {
  title: 'Containers/Carousel',
  component: CpuiCarousel,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiCarousel, CpuiCarouselIndicatorDots, CpuiCarouselIndicatorLines, CpuiStatusPage, CpuiButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/carousel`. `cpui-carousel` (CpuiCarousel) shows each child as a page: ' +
          '`aria-label`, `orientation`, `spacing`, `interactive`, `allowMouseDrag`, `allowScrollWheel`; ' +
          '`position`, `nPages`, `currentPage` signals, `scrollTo(index, animate)` and ' +
          '`(pageChanged)`. Touch, touchpads and scroll bars scroll natively with CSS scroll snapping; a mouse ' +
          'drags it through the swipe tracker; a mouse wheel turns one page per step (decision 0036). Every swipe, ' +
          'flick, drag or wheel step moves at most one page; libadwaita\'s `allow-long-swipes` is not offered (decision 0048). Keys: arrows ' +
          'along its orientation (mirrored in RTL), Page Up / Down, Home / End. It is an APG Carousel region; ' +
          'pages are slides named "1 of 3" unless named by the app. `cpui-carousel-indicator-dots` and ' +
          '`cpui-carousel-indicator-lines` `[carousel]` follow its position. Harness: `commonpoint-health-coreui/carousel/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiCarousel>;

const pages = `
  <cpui-status-page title="Allergies" description="Penicillin — rash (moderate)" />
  <cpui-status-page title="Medications" description="Metoprolol 25 mg twice daily">
    <button cpui-button pill (click)="c.scrollTo(0)">Return to the First Page</button>
  </cpui-status-page>
  <cpui-status-page title="Problems" description="Hypertension, type 2 diabetes" />`;

/** Pages with dots under them, as in the libadwaita demo; the arrows turn the page. */
export const Dots: Story = {
  render: () => ({
    props: { changed: [] as number[] },
    template: `
      <div class="background" style="display: grid; padding: 12px">
        <cpui-carousel #c aria-label="Patient summary" style="block-size: 320px" (pageChanged)="changed.push($event)">${pages}</cpui-carousel>
        <cpui-carousel-indicator-dots [carousel]="c" />
        <output class="caption dim-label" style="text-align: center">Current page: {{ c.currentPage() + 1 }}</output>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>('.cpui-carousel > .viewport')!;
    // Pages are counted after the first render.
    await waitFor(() => expect(canvasElement.querySelectorAll('.dot').length).toBe(3));
    viewport.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(canvasElement.querySelector('output')!.textContent).toContain('2'));
    await expect(canvasElement.querySelectorAll('.dot')[1]!.classList).toContain('current');
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(canvasElement.querySelector('output')!.textContent).toContain('1'));
    viewport.blur();
  },
};

/** Line indicators, on the second page, with 12px between pages. */
export const Lines: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; padding: 12px">
        <cpui-carousel #c aria-label="Patient summary" [spacing]="12" style="block-size: 320px">${pages}</cpui-carousel>
        <cpui-carousel-indicator-lines [carousel]="c" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const carousel = canvasElement.querySelector('cpui-carousel')!;
    const lines = canvasElement.querySelector<HTMLElement>('cpui-carousel-indicator-lines')!;
    await waitFor(() => expect(lines.querySelectorAll('.line:not(.active)').length).toBe(3));
    carousel.querySelector<HTMLElement>('.viewport')!.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(lines.style.getPropertyValue('--cpui-carousel-position')).toBe('2'));
    carousel.querySelector<HTMLElement>('.viewport')!.blur();
  },
};

/** A vertical carousel with vertical dots beside it. */
export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; padding: 12px">
        <cpui-carousel #c aria-label="Patient summary" orientation="vertical" style="flex: 1; block-size: 360px">${pages}</cpui-carousel>
        <cpui-carousel-indicator-dots [carousel]="c" orientation="vertical" />
      </div>`,
  }),
};

/** Not interactive: only the app turns the pages (here, the buttons). */
export const NotInteractive: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 6px; padding: 12px">
        <cpui-carousel #c aria-label="Patient summary" [interactive]="false" style="block-size: 280px">${pages}</cpui-carousel>
        <cpui-carousel-indicator-dots [carousel]="c" />
        <div style="display: flex; gap: 6px; justify-content: center">
          <button cpui-button (click)="c.scrollTo(c.currentPage() - 1)">Previous</button>
          <button cpui-button (click)="c.scrollTo(c.currentPage() + 1)">Next</button>
        </div>
      </div>`,
  }),
};
