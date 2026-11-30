// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiFileDropZone, fileMatchesAccept, formatFileSize, type CpuiFileRejection } from './file-drop-zone';
import { CpuiFileDropZoneHarness } from './testing/file-drop-zone-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CpuiFileDropZone],
  template: `
    <cpui-file-drop-zone
      title="Drop scanned documents here"
      description="PDF, JPEG or PNG, up to 25 MB each"
      accept=".pdf,.jpg,.jpeg,.png"
      [maxSize]="25e6"
      [multiple]="multiple()"
      [formControl]="files"
      (rejected)="rejections = $event"
    />
  `,
})
class Host {
  readonly multiple = signal(true);
  rejections: CpuiFileRejection[] = [];
  readonly files = new FormControl<File[]>([], { nonNullable: true });
  readonly zone = viewChild.required(CpuiFileDropZone);
}

function file(name: string, type: string, size = 10): File {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

/** A drag event as a browser sends it, with only types and items readable. */
function drag(type: string, items: { kind: string; type: string }[]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: ['Files'], items, files: [], dropEffect: 'none' },
  });
  return event;
}

describe('CpuiFileDropZone', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, loader, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the title, description and a chooser for the accepted types', async () => {
    const { loader, el } = setup();
    const zone = await loader.getHarness(CpuiFileDropZoneHarness);
    expect(await zone.getTitle()).toBe('Drop scanned documents here');
    expect(await zone.getDescription()).toBe('PDF, JPEG or PNG, up to 25 MB each');
    expect(await zone.getChooseLabel()).toBe('Choose files…');
    expect(await zone.getAccept()).toBe('.pdf,.jpg,.jpeg,.png');
    expect(await zone.isMultiple()).toBe(true);
    const group = el.querySelector('.zone') as HTMLElement;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-labelledby')).toBe(el.querySelector('.zone-title')?.id);
    const input = el.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input.tabIndex).toBe(-1);
    expect(input.getAttribute('aria-hidden')).toBe('true');
  });

  it('adds accepted files to the form value and rejects the rest with reasons', () => {
    const { host, fixture } = setup();
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
    const pdf = file('card.pdf', 'application/pdf');
    const docx = file('intake.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const big = file('chart.pdf', 'application/pdf', 48e6);
    host.zone().addFiles([pdf, docx, big]);
    fixture.detectChanges();
    expect(host.files.value).toEqual([pdf]);
    expect(host.rejections.map((r) => [r.file.name, r.reason, r.message])).toEqual([
      ['intake.docx', 'type', 'This file type isn’t accepted'],
      ['chart.pdf', 'size', '48 MB is over the 25 MB limit'],
    ]);
    expect(announce).toHaveBeenCalledWith('Added 1 file. 2 files can’t be added');
    host.zone().addFiles([file('scan.png', 'image/png')]);
    expect(host.files.value.length).toBe(2);
    host.zone().remove(pdf);
    expect(host.files.value.map((f) => f.name)).toEqual(['scan.png']);
  });

  it('keeps one file when multiple is off', async () => {
    const { host, fixture, loader } = setup();
    host.multiple.set(false);
    fixture.detectChanges();
    expect(await (await loader.getHarness(CpuiFileDropZoneHarness)).isMultiple()).toBe(false);
    host.zone().addFiles([file('a.pdf', 'application/pdf')]);
    host.zone().addFiles([file('b.pdf', 'application/pdf')]);
    expect(host.files.value.map((f) => f.name)).toEqual(['b.pdf']);
  });

  it('shows the drag state, and refuses a drag whose types are not accepted', async () => {
    const { fixture, loader, el } = setup();
    const zone = await loader.getHarness(CpuiFileDropZoneHarness);
    const target = el.querySelector('.zone') as HTMLElement;
    target.dispatchEvent(drag('dragenter', [{ kind: 'file', type: 'application/pdf' }, { kind: 'file', type: 'image/png' }]));
    fixture.detectChanges();
    expect(await zone.isDragActive()).toBe(true);
    expect(await zone.isDragRejected()).toBe(false);
    expect(await zone.getTitle()).toBe('Release to add');
    expect(await zone.getDescription()).toBe('2 files');
    target.dispatchEvent(drag('dragleave', []));
    fixture.detectChanges();
    expect(await zone.isDragActive()).toBe(false);
    target.dispatchEvent(drag('dragenter', [{ kind: 'file', type: 'application/msword' }]));
    fixture.detectChanges();
    expect(await zone.isDragRejected()).toBe(true);
    expect(await zone.getTitle()).toBe('These files can’t be added');
    expect(await zone.getDescription()).toBe('PDF, JPEG or PNG, up to 25 MB each');
  });

  it('follows disabled from forms', async () => {
    const { host, fixture, loader } = setup();
    host.files.disable();
    fixture.detectChanges();
    const zone = await loader.getHarness(CpuiFileDropZoneHarness);
    expect(await zone.isDisabled()).toBe(true);
  });
});

describe('file helpers', () => {
  it('matches accept lists as a file input does', () => {
    expect(fileMatchesAccept({ name: 'A.PDF', type: '' }, '.pdf')).toBe(true);
    expect(fileMatchesAccept({ name: 'a.png', type: 'image/png' }, 'image/*')).toBe(true);
    expect(fileMatchesAccept({ name: 'a.txt', type: 'text/plain' }, 'image/*,.pdf')).toBe(false);
    expect(fileMatchesAccept({ name: 'a.txt', type: 'text/plain' }, '')).toBe(true);
  });

  it('formats sizes in decimal units', () => {
    expect(formatFileSize(500, 'en-US')).toBe('500 bytes');
    expect(formatFileSize(1_234_567, 'en-US')).toBe('1.2 MB');
    expect(formatFileSize(25e6, 'en-US')).toBe('25 MB');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiFileDropZone],
  template: `<cpui-file-drop-zone compact title="Insurance card" />`,
})
class CompactHost {}

describe('CpuiFileDropZone compact', () => {
  it('names the zone with its title', async () => {
    const fixture = TestBed.createComponent(CompactHost);
    fixture.detectChanges();
    const zone = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiFileDropZoneHarness);
    expect(await zone.isCompact()).toBe(true);
    expect(await zone.getTitle()).toBe('Insurance card');
    expect(await zone.getChooseLabel()).toBe('Drop or choose');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CpuiFileDropZone],
  template: `<cpui-file-drop-zone title="Drop the referral here" [formControl]="files" />`,
})
class InvalidHost {
  readonly files = new FormControl<File[]>([], { nonNullable: true, validators: Validators.required });
}

describe('CpuiFileDropZone validity', () => {
  it('sets aria-invalid once the invalid control is touched', async () => {
    const fixture = TestBed.createComponent(InvalidHost);
    fixture.detectChanges();
    const zone = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiFileDropZoneHarness);
    expect(await zone.isInvalid()).toBe(false);
    fixture.componentInstance.files.markAsTouched();
    expect(await zone.isInvalid()).toBe(true);
  });
});
