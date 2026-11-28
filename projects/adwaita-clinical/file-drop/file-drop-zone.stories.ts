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
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowPrefix, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwProgressBar } from 'adwaita-clinical/progress-bar';
import { AdwFileDropZone, formatFileSize, type AdwFileRejection } from './file-drop-zone';

const imports = [AdwFileDropZone, AdwButton, AdwIcon, AdwBoxedList, AdwActionRow, AdwRowPrefix, AdwRowSuffix, AdwProgressBar];

/** The interactive zone: added and rejected files listed as rows (nothing is uploaded). */
@Component({
  selector: 'adw-story-file-drop',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-file-drop-zone #zone heading="Drop scanned documents here" description="PDF, JPEG or PNG, up to 25 MB each"
                        accept=".pdf,.jpg,.jpeg,.png" [maxSize]="25e6" [(value)]="files"
                        (rejected)="rejected.set([...rejected(), ...$event])" />
    @if (files().length || rejected().length) {
      <adw-boxed-list style="margin-block-start: 12px">
        @for (file of files(); track file) {
          <adw-action-row [title]="file.name" [subtitle]="size(file.size)" iconName="paper-sheet-symbolic">
            <button adw-button flat adwRowSuffix [attr.aria-label]="'Remove ' + file.name" (click)="zone.remove(file)">
              <adw-icon name="user-trash-symbolic" />
            </button>
          </adw-action-row>
        }
        @for (r of rejected(); track r) {
          <adw-action-row [title]="r.file.name" [subtitle]="r.message" iconName="paper-sheet-symbolic" class="upload-error">
            <button adw-button flat adwRowSuffix [attr.aria-label]="'Remove ' + r.file.name" (click)="dismiss(r)">
              <adw-icon name="user-trash-symbolic" />
            </button>
          </adw-action-row>
        }
      </adw-boxed-list>
    }
  `,
  styles: `.upload-error .subtitle { color: var(--error-color); opacity: 1; }`,
  encapsulation: ViewEncapsulation.None,
})
class FileDropDemo {
  private readonly locale = inject(LOCALE_ID);
  protected readonly files = signal<File[]>([]);
  protected readonly rejected = signal<AdwFileRejection[]>([]);

  protected size(bytes: number): string {
    return formatFileSize(bytes, this.locale);
  }

  protected dismiss(rejection: AdwFileRejection): void {
    this.rejected.set(this.rejected().filter((r) => r !== rejection));
  }
}

/** A zone held in a drag state, for screenshots: a drag with these MIME types is sent on render. */
@Component({
  selector: 'adw-story-file-drag',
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

const meta: Meta<AdwFileDropZone> = {
  title: 'Controls/File Drop Zone',
  component: AdwFileDropZone,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...imports, FileDropDemo, FileDragState] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/file-drop` (decision 0062). `adw-file-drop-zone` takes files dropped on ' +
          'it or chosen with its "Choose files…" button (the native file chooser: the keyboard and screen reader ' +
          'path). Value `File[]` (`[(value)]` or Angular forms). `accept` (as on a file input), `multiple` ' +
          '(default true), `maxSize` in bytes; files that fail are emitted in `rejected` with a reason and a ' +
          'message, and the app lists them. While files are dragged over it only the border changes: accent with ' +
          'a soft glow, or the error colour when the dragged types can’t be added. `heading`, `description`, ' +
          '`compact` (an inline zone for a row), `disabled`. Nothing is uploaded: list the files as rows with a ' +
          'progress bar while the app uploads them (see Upload list rows). Harness: `adwaita-clinical/file-drop/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwFileDropZone>;

export const Interactive: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px; max-inline-size: 36rem"><adw-story-file-drop /></div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 24px; max-inline-size: 48rem">
        <adw-story-file-drag [types]="['application/pdf', 'image/png', 'image/jpeg']">
          <adw-file-drop-zone heading="Drop scanned documents here" description="PDF, JPEG or PNG, up to 25 MB each" accept=".pdf,.jpg,.jpeg,.png" />
        </adw-story-file-drag>
        <adw-story-file-drag [types]="['application/msword']">
          <adw-file-drop-zone heading="Drop scanned documents here" description="Only PDF, JPEG or PNG" accept=".pdf,.jpg,.jpeg,.png" />
        </adw-story-file-drag>
        <adw-file-drop-zone heading="Uploads are closed" description="The visit is signed" disabled />
        <adw-boxed-list style="align-self: start">
          <adw-action-row title="Insurance card" subtitle="Front and back">
            <adw-file-drop-zone adwRowSuffix compact heading="Insurance card" accept="image/*,.pdf" />
          </adw-action-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const UploadListRows: Story = {
  name: 'Upload list rows',
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; max-inline-size: 36rem">
        <adw-boxed-list>
          <adw-action-row title="insurance-card-front.pdf" subtitle="1.2 MB · uploaded" iconName="paper-sheet-symbolic">
            <adw-icon adwRowSuffix name="circle-check-symbolic" label="Uploaded" style="color: var(--success-color)" />
            <button adw-button flat adwRowSuffix aria-label="Remove insurance-card-front.pdf"><adw-icon name="user-trash-symbolic" /></button>
          </adw-action-row>
          <adw-action-row title="referral-letter.jpg" iconName="paper-sheet-symbolic">
            <adw-progress-bar adwRowSuffix aria-label="Uploading referral-letter.jpg" [fraction]="0.62" showText style="inline-size: 8rem" />
            <button adw-button flat adwRowSuffix aria-label="Cancel upload"><adw-icon name="window-close-symbolic" /></button>
          </adw-action-row>
          <adw-action-row title="intake.docx" subtitle="This file type isn’t accepted" iconName="paper-sheet-symbolic" class="upload-error">
            <button adw-button flat adwRowSuffix aria-label="Remove intake.docx"><adw-icon name="user-trash-symbolic" /></button>
          </adw-action-row>
          <adw-action-row title="full-chart-export.pdf" subtitle="48 MB is over the 25 MB limit" iconName="paper-sheet-symbolic" class="upload-error">
            <button adw-button flat adwRowSuffix aria-label="Remove full-chart-export.pdf"><adw-icon name="user-trash-symbolic" /></button>
          </adw-action-row>
        </adw-boxed-list>
        <style>.upload-error .subtitle { color: var(--error-color); opacity: 1; }</style>
      </div>`,
  }),
};
