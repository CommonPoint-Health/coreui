// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CpuiEditableLabel } from './editable-label';
import { CpuiEditableLabelHarness } from './testing/editable-label-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiEditableLabel],
  template: `<cpui-editable-label label="Room" [(text)]="text" [disabled]="disabled()" [readonly]="readonly()" (changed)="changes.push($event)" /><button>other</button>`,
})
class Host {
  readonly text = signal('4B');
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly changes: string[] = [];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiEditableLabel, ReactiveFormsModule],
  template: `<cpui-editable-label label="Alias" [formControl]="control" />`,
})
class FormHost {
  readonly control = new FormControl('Jo', { nonNullable: true, validators: Validators.maxLength(3) });
}

async function setup<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  const harness = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiEditableLabelHarness);
  return { fixture, harness, host: fixture.nativeElement.querySelector('.cpui-editable-label') as HTMLElement };
}

describe('CpuiEditableLabel', () => {
  afterEach(() => vi.useRealTimers());

  it('is a button named by its label and text while not editing', async () => {
    const { harness, host } = await setup(Host);
    expect(await harness.getText()).toBe('4B');
    expect(host.getAttribute('role')).toBe('button');
    expect(host.getAttribute('tabindex')).toBe('0');
    expect(await harness.getAccessibleName()).toBe('Room: 4B');
    expect(host.getAttribute('aria-description')).toBe('Press Enter to edit');
  });

  it('readonly: a read-only text box named by its label that never starts editing', async () => {
    const { fixture, harness, host } = await setup(Host);
    fixture.componentInstance.readonly.set(true);
    fixture.detectChanges();
    expect(await harness.isReadonly()).toBe(true);
    expect(host.getAttribute('role')).toBe('textbox');
    expect(host.getAttribute('tabindex')).toBe('0');
    expect(await harness.getAccessibleName()).toBe('Room');
    expect(host.getAttribute('aria-description')).toBeNull();
    await harness.startEditing();
    expect(await harness.isEditing()).toBe(false);
    await harness.startEditingWithKeyboard();
    expect(await harness.isEditing()).toBe(false);
  });

  it('becoming readonly while editing discards the edit', async () => {
    const { fixture, harness } = await setup(Host);
    await harness.setText('9Z');
    fixture.componentInstance.readonly.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await harness.isEditing()).toBe(false);
    expect(fixture.componentInstance.text()).toBe('4B');
  });

  it('edits on click, keeps the text on Enter and returns focus to the label', async () => {
    const { fixture, harness, host } = await setup(Host);
    await harness.setText('5C');
    expect(await harness.isEditing()).toBe(true);
    expect(host.getAttribute('role')).toBeNull();
    expect(host.querySelector('input')!.getAttribute('aria-label')).toBe('Room');
    await harness.commit();
    expect(await harness.isEditing()).toBe(false);
    expect(fixture.componentInstance.text()).toBe('5C');
    expect(fixture.componentInstance.changes).toEqual(['5C']);
    expect(document.activeElement).toBe(host);
  });

  it('starts editing with Enter, focusing the field with its text selected', async () => {
    const { harness, host } = await setup(Host);
    await harness.startEditingWithKeyboard();
    const field = host.querySelector('input')!;
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 2]);
  });

  it('restores the old text on Escape', async () => {
    const { fixture, harness } = await setup(Host);
    await harness.setText('zzz');
    await harness.cancel();
    expect(await harness.getText()).toBe('4B');
    expect(fixture.componentInstance.changes).toEqual([]);
    await harness.startEditing();
    expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).value).toBe('4B');
  });

  it('keeps the edit when focus leaves, without taking focus back', async () => {
    vi.useFakeTimers();
    const { fixture, host } = await setup(Host);
    host.click();
    fixture.detectChanges();
    const field = host.querySelector('input')!;
    field.value = '7A';
    field.dispatchEvent(new Event('input'));
    const other = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    other.focus();
    vi.advanceTimersByTime(100);
    fixture.detectChanges();
    expect(fixture.componentInstance.text()).toBe('7A');
    expect(host.classList.contains('editing')).toBe(false);
    expect(document.activeElement).toBe(other);
  });

  it('cannot be edited while disabled, and stops editing when disabled', async () => {
    const { fixture, harness, host } = await setup(Host);
    await harness.setText('9');
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await harness.isEditing()).toBe(false);
    expect(fixture.componentInstance.text()).toBe('4B');
    expect(await harness.isDisabled()).toBe(true);
    expect(host.getAttribute('tabindex')).toBe('-1');
    host.click();
    fixture.detectChanges();
    expect(await harness.isEditing()).toBe(false);
  });

  it('works as a form control, with aria-invalid and disabled from the form', async () => {
    const { fixture, harness, host } = await setup(FormHost);
    const control = fixture.componentInstance.control;
    expect(await harness.getText()).toBe('Jo');
    await harness.setText('Jonathan');
    await harness.commit();
    expect(control.value).toBe('Jonathan');
    expect(control.touched).toBe(true);
    expect(host.getAttribute('aria-invalid')).toBe('true');
    control.setValue('Al');
    control.disable();
    fixture.detectChanges();
    expect(await harness.getText()).toBe('Al');
    expect(await harness.isDisabled()).toBe(true);
  });
});
