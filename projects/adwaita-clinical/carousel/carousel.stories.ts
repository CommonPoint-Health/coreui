// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwCarousel } from './carousel';
import { AdwCarouselIndicatorDots, AdwCarouselIndicatorLines } from './carousel-indicators';

const meta: Meta<AdwCarousel> = {
  title: 'Containers/Carousel',
  component: AdwCarousel,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwCarousel, AdwCarouselIndicatorDots, AdwCarouselIndicatorLines, AdwStatusPage, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/carousel`. `adw-carousel` (AdwCarousel) shows each child as a page: ' +
          '`aria-label`, `orientation`, `spacing`, `interactive`, `allowMouseDrag`, `allowScrollWheel`; ' +
          '`position`, `nPages`, `currentPage` signals, `scrollTo(index, animate)` and ' +
          '`(pageChanged)`. Touch, touchpads and scroll bars scroll natively with CSS scroll snapping; a mouse ' +
          'drags it through the swipe tracker; a mouse wheel turns one page per step (decision 0036). Every swipe, ' +
          'flick, drag or wheel step moves at most one page; libadwaita\'s `allow-long-swipes` is not offered (decision 0048). Keys: arrows ' +
          'along its orientation (mirrored in RTL), Page Up / Down, Home / End. It is an APG Carousel region; ' +
          'pages are slides named "1 of 3" unless named by the app. `adw-carousel-indicator-dots` and ' +
          '`adw-carousel-indicator-lines` `[carousel]` follow its position. Harness: `adwaita-clinical/carousel/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwCarousel>;

const pages = `
  <adw-status-page title="Allergies" description="Penicillin — rash (moderate)" />
  <adw-status-page title="Medications" description="Metoprolol 25 mg twice daily">
    <button adw-button pill (click)="c.scrollTo(0)">Return to the First Page</button>
  </adw-status-page>
  <adw-status-page title="Problems" description="Hypertension, type 2 diabetes" />`;

/** Pages with dots under them, as in the libadwaita demo; the arrows turn the page. */
export const Dots: Story = {
  render: () => ({
    props: { changed: [] as number[] },
    template: `
      <div class="background" style="display: grid; padding: 12px">
        <adw-carousel #c aria-label="Patient summary" style="block-size: 320px" (pageChanged)="changed.push($event)">${pages}</adw-carousel>
        <adw-carousel-indicator-dots [carousel]="c" />
        <output class="caption dim-label" style="text-align: center">Current page: {{ c.currentPage() + 1 }}</output>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>('.adw-carousel > .viewport')!;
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
        <adw-carousel #c aria-label="Patient summary" [spacing]="12" style="block-size: 320px">${pages}</adw-carousel>
        <adw-carousel-indicator-lines [carousel]="c" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const carousel = canvasElement.querySelector('adw-carousel')!;
    const lines = canvasElement.querySelector<HTMLElement>('adw-carousel-indicator-lines')!;
    await waitFor(() => expect(lines.querySelectorAll('.line:not(.active)').length).toBe(3));
    carousel.querySelector<HTMLElement>('.viewport')!.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(lines.style.getPropertyValue('--ac-carousel-position')).toBe('2'));
    carousel.querySelector<HTMLElement>('.viewport')!.blur();
  },
};

/** A vertical carousel with vertical dots beside it. */
export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; padding: 12px">
        <adw-carousel #c aria-label="Patient summary" orientation="vertical" style="flex: 1; block-size: 360px">${pages}</adw-carousel>
        <adw-carousel-indicator-dots [carousel]="c" orientation="vertical" />
      </div>`,
  }),
};

/** Not interactive: only the app turns the pages (here, the buttons). */
export const NotInteractive: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 6px; padding: 12px">
        <adw-carousel #c aria-label="Patient summary" [interactive]="false" style="block-size: 280px">${pages}</adw-carousel>
        <adw-carousel-indicator-dots [carousel]="c" />
        <div style="display: flex; gap: 6px; justify-content: center">
          <button adw-button (click)="c.scrollTo(c.currentPage() - 1)">Previous</button>
          <button adw-button (click)="c.scrollTo(c.currentPage() + 1)">Next</button>
        </div>
      </div>`,
  }),
};
