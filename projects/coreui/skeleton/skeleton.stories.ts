// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiAvatar } from 'commonpoint-health-coreui/avatar';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiActionRow, CpuiBoxedList, CpuiRowPrefix } from 'commonpoint-health-coreui/list';
import { CpuiSkeleton } from './skeleton';

const grid = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px';

/** The delayed-show pattern: aria-busy on the region, one "Loading…", the row's height kept. */
@Component({
  selector: 'cpui-skeleton-delay-demo',
  imports: [CpuiSkeleton, CpuiAvatar, CpuiButton, CpuiBoxedList, CpuiActionRow, CpuiRowPrefix],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-boxed-list [attr.aria-busy]="loading() ? 'true' : null" aria-label="Patient">
      @if (loading()) {
        <cpui-action-row>
          <cpui-skeleton cpuiRowPrefix shape="circle" style="inline-size: 32px; block-size: 32px" />
          <div cpuiRowPrefix style="inline-size: 12rem">
            <cpui-skeleton [width]="60" />
            <cpui-skeleton class="caption" [width]="40" />
          </div>
        </cpui-action-row>
      } @else {
        <cpui-action-row title="Rosa Alvarez" subtitle="MRN 100482 · 65 y">
          <cpui-avatar cpuiRowPrefix text="Rosa Alvarez" showInitials [size]="32" />
        </cpui-action-row>
      }
    </cpui-boxed-list>
    <div style="display: flex; gap: 8px; margin-block-start: 12px">
      <button cpui-button (click)="load(150)">Fast load (150 ms)</button>
      <button cpui-button (click)="load(2000)">Slow load (2 s)</button>
    </div>
  `,
})
class DelayDemo {
  private readonly announcer = inject(LiveAnnouncer);
  protected readonly loading = signal(false);

  protected load(ms: number): void {
    this.loading.set(true);
    void this.announcer.announce('Loading…', 'polite');
    setTimeout(() => this.loading.set(false), ms);
  }
}

const meta: Meta<CpuiSkeleton> = {
  title: 'Controls/Skeleton',
  component: CpuiSkeleton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiSkeleton, CpuiBoxedList, CpuiActionRow, CpuiRowPrefix, DelayDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/skeleton`. `.skeleton` (with `.circle`, `.card`, `.button`) on any ' +
          'element draws a placeholder; `cpui-skeleton` adds text `lines` one line-height tall in the surrounding ' +
          'font (last line shorter, `width` for one line), `shape` (text, circle, rect) and `delay` (ms, default ' +
          '300; the space is kept). Skeletons are `aria-hidden`: put `aria-busy="true"` on the loading region and ' +
          'announce "Loading…" once with the CDK `LiveAnnouncer`. Still under reduced motion; `GrayText` under ' +
          'forced colours. Harness: `commonpoint-health-coreui/skeleton/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiSkeleton>;

export const TextLines: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${grid}">
        <div class="card" style="padding: 16px"><cpui-skeleton [delay]="0" /></div>
        <div class="card" style="padding: 16px"><cpui-skeleton lines="3" [delay]="0" /></div>
        <div class="card title-2" style="padding: 16px"><cpui-skeleton lines="2" [delay]="0" /></div>
      </div>`,
  }),
};

export const Shapes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 20px; align-items: center">
        <span class="skeleton circle" style="inline-size: 32px; block-size: 32px"></span>
        <span class="skeleton circle" style="inline-size: 48px; block-size: 48px"></span>
        <span class="skeleton card" style="inline-size: 120px; block-size: 72px"></span>
        <span class="skeleton card" style="inline-size: 200px; block-size: 72px"></span>
        <span class="skeleton button" style="inline-size: 96px"></span>
      </div>`,
  }),
};

export const ListRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 32rem">
        <cpui-boxed-list aria-busy="true" aria-label="Patients">
          @for (w of [[55, 32], [68, 26], [46, 40]]; track $index) {
            <cpui-action-row>
              <span cpuiRowPrefix class="skeleton circle" style="inline-size: 32px; block-size: 32px" aria-hidden="true"></span>
              <div cpuiRowPrefix style="inline-size: 16rem">
                <cpui-skeleton [width]="w[0]" [delay]="0" />
                <cpui-skeleton class="caption" [width]="w[1]" [delay]="0" />
              </div>
            </cpui-action-row>
          }
        </cpui-boxed-list>
      </div>`,
  }),
};

export const Cards: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${grid}" aria-busy="true">
        <div class="card" style="overflow: hidden">
          <span class="skeleton" style="block-size: 96px; border-radius: 0" aria-hidden="true"></span>
          <div style="padding: 16px">
            <cpui-skeleton class="heading" [width]="70" [delay]="0" />
            <cpui-skeleton class="caption" lines="2" [delay]="0" />
          </div>
        </div>
        <div class="card" style="padding: 16px">
          <cpui-skeleton class="heading" [width]="50" [delay]="0" />
          <div style="display: flex; gap: 8px; margin-block-start: 10px" aria-hidden="true">
            <span class="skeleton button" style="flex: 1"></span>
            <span class="skeleton button" style="inline-size: 80px"></span>
          </div>
        </div>
      </div>`,
  }),
};

export const DelayedShow: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 16px; max-inline-size: 32rem"><cpui-skeleton-delay-demo /></div>` }),
};
