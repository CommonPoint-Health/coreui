// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiRowPrefix, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiProgressBar } from 'commonpoint-health-coreui/progress-bar';
import { CpuiFileDropZone, formatFileSize, type CpuiFileRejection } from './file-drop-zone';

const imports = [CpuiFileDropZone, CpuiButton, CpuiIcon, CpuiBoxedList, CpuiActionRow, CpuiRowPrefix, CpuiRowSuffix, CpuiProgressBar];

/** The interactive zone: added and rejected files listed as rows (nothing is uploaded). */
@Component({
  selector: 'cpui-story-file-drop',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-file-drop-zone #zone title="Drop scanned documents here" description="PDF, JPEG or PNG, up to 25 MB each"
                        accept=".pdf,.jpg,.jpeg,.png" [maxSize]="25e6" [(value)]="files"
                        (rejected)="rejected.set([...rejected(), ...$event])" />
    @if (files().length || rejected().length) {
      <cpui-boxed-list style="margin-block-start: 12px">
        @for (file of files(); track file) {
          <cpui-action-row [title]="file.name" [subtitle]="size(file.size)" iconName="paper-sheet-symbolic">
            <button cpui-button flat cpuiRowSuffix [attr.aria-label]="'Remove ' + file.name" (click)="zone.remove(file)">
              <cpui-icon name="user-trash-symbolic" />
            </button>
          </cpui-action-row>
        }
        @for (r of rejected(); track r) {
          <cpui-action-row [title]="r.file.name" [subtitle]="r.message" iconName="paper-sheet-symbolic" class="upload-error">
            <button cpui-button flat cpuiRowSuffix [attr.aria-label]="'Remove ' + r.file.name" (click)="dismiss(r)">
              <cpui-icon name="user-trash-symbolic" />
            </button>
          </cpui-action-row>
        }
      </cpui-boxed-list>
    }
  `,
  styles: `.upload-error .subtitle { color: var(--error-color); opacity: 1; }`,
  encapsulation: ViewEncapsulation.None,
})
class FileDropDemo {
  private readonly locale = inject(LOCALE_ID);
  protected readonly files = signal<File[]>([]);
  protected readonly rejected = signal<CpuiFileRejection[]>([]);

  protected size(bytes: number): string {
    return formatFileSize(bytes, this.locale);
  }

  protected dismiss(rejection: CpuiFileRejection): void {
    this.rejected.set(this.rejected().filter((r) => r !== rejection));
  }
}

/** A zone held in a drag state, for screenshots: a drag with these MIME types is sent on render. */
@Component({
  selector: 'cpui-story-file-drag',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
})
class FileDragState {
  readonly types = input<string[]>([]);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const zone = host.querySelector('.zone');
      const event = new Event('dragenter', { bubbles: true, cancelable: true });
      const items = this.types().map((type) => ({ kind: 'file', type }));
      Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], items, files: [], dropEffect: 'none' } });
      zone?.dispatchEvent(event);
    });
  }
}

const meta: Meta<CpuiFileDropZone> = {
  title: 'Controls/File Drop Zone',
  component: CpuiFileDropZone,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...imports, FileDropDemo, FileDragState] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/file-drop` (decision 0062). `cpui-file-drop-zone` takes files dropped on ' +
          'it or chosen with its "Choose files…" button (the native file chooser: the keyboard and screen reader ' +
          'path). Value `File[]` (`[(value)]` or Angular forms). `accept` (as on a file input), `multiple` ' +
          '(default true), `maxSize` in bytes; files that fail are emitted in `rejected` with a reason and a ' +
          'message, and the app lists them. While files are dragged over it only the border changes: accent with ' +
          'a soft glow, or the error colour when the dragged types can’t be added. `title`, `description`, ' +
          '`compact` (an inline zone for a row), `disabled`. Nothing is uploaded: list the files as rows with a ' +
          'progress bar while the app uploads them (see Upload list rows). Harness: `commonpoint-health-coreui/file-drop/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiFileDropZone>;

export const Interactive: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px; max-inline-size: 36rem"><cpui-story-file-drop /></div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 24px; max-inline-size: 48rem">
        <cpui-story-file-drag [types]="['application/pdf', 'image/png', 'image/jpeg']">
          <cpui-file-drop-zone title="Drop scanned documents here" description="PDF, JPEG or PNG, up to 25 MB each" accept=".pdf,.jpg,.jpeg,.png" />
        </cpui-story-file-drag>
        <cpui-story-file-drag [types]="['application/msword']">
          <cpui-file-drop-zone title="Drop scanned documents here" description="Only PDF, JPEG or PNG" accept=".pdf,.jpg,.jpeg,.png" />
        </cpui-story-file-drag>
        <cpui-file-drop-zone title="Uploads are closed" description="The visit is signed" disabled />
        <cpui-boxed-list style="align-self: start">
          <cpui-action-row title="Insurance card" subtitle="Front and back">
            <cpui-file-drop-zone cpuiRowSuffix compact title="Insurance card" accept="image/*,.pdf" />
          </cpui-action-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const UploadListRows: Story = {
  name: 'Upload list rows',
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; max-inline-size: 36rem">
        <cpui-boxed-list>
          <cpui-action-row title="insurance-card-front.pdf" subtitle="1.2 MB · uploaded" iconName="paper-sheet-symbolic">
            <cpui-icon cpuiRowSuffix name="circle-check-symbolic" label="Uploaded" style="color: var(--success-color)" />
            <button cpui-button flat cpuiRowSuffix aria-label="Remove insurance-card-front.pdf"><cpui-icon name="user-trash-symbolic" /></button>
          </cpui-action-row>
          <cpui-action-row title="referral-letter.jpg" iconName="paper-sheet-symbolic">
            <cpui-progress-bar cpuiRowSuffix aria-label="Uploading referral-letter.jpg" [fraction]="0.62" showText style="inline-size: 8rem" />
            <button cpui-button flat cpuiRowSuffix aria-label="Cancel upload"><cpui-icon name="window-close-symbolic" /></button>
          </cpui-action-row>
          <cpui-action-row title="intake.docx" subtitle="This file type isn’t accepted" iconName="paper-sheet-symbolic" class="upload-error">
            <button cpui-button flat cpuiRowSuffix aria-label="Remove intake.docx"><cpui-icon name="user-trash-symbolic" /></button>
          </cpui-action-row>
          <cpui-action-row title="full-chart-export.pdf" subtitle="48 MB is over the 25 MB limit" iconName="paper-sheet-symbolic" class="upload-error">
            <button cpui-button flat cpuiRowSuffix aria-label="Remove full-chart-export.pdf"><cpui-icon name="user-trash-symbolic" /></button>
          </cpui-action-row>
        </cpui-boxed-list>
        <style>.upload-error .subtitle { color: var(--error-color); opacity: 1; }</style>
      </div>`,
  }),
};
