// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiScale, CpuiScaleWrapper, ScaleMark } from './scale';
import { CpuiScaleHarness, CpuiScaleWrapperHarness } from './testing/scale-harness';

registerLocaleData(localeDe);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiScale, CpuiScaleWrapper, ReactiveFormsModule],
  template: `
    <label for="pain">Pain</label>
    <input type="range" cpui-scale id="pain" [min]="0" [max]="10" [formControl]="pain" />
    <cpui-scale-wrapper drawValue [digits]="1" [marks]="marks()">
      <input type="range" cpui-scale aria-label="Volume" [min]="0" [max]="200" [step]="0.5" [(value)]="volume" />
    </cpui-scale-wrapper>
    <input type="range" cpui-scale orientation="vertical" aria-label="Level" [(value)]="level" disabled />
    <input type="range" cpui-scale id="play" aria-label="Position" [max]="60" [formControl]="position"
      [fillLevel]="loaded()" showFillLevel [restrictToFillLevel]="restrict()" [hasOrigin]="origin()" />
  `,
})
class Host {
  readonly pain = new FormControl(3, { nonNullable: true, validators: Validators.min(1) });
  readonly volume = signal<number | null>(50);
  readonly level = signal<number | null>(25);
  readonly position = new FormControl(10, { nonNullable: true });
  readonly loaded = signal<number | null>(30);
  readonly restrict = signal(true);
  readonly origin = signal(true);
  readonly marks = signal<ScaleMark[]>([
    { value: 0, label: 'Off' },
    { value: 100, position: 'before' },
    { value: 200, label: 'Max' },
    { value: 500, label: 'Out of range' },
  ]);
}

describe('CpuiScale', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('keeps the native range input and sets its range', async () => {
    const { fixture, loader } = setup();
    const el = fixture.nativeElement.querySelector('#pain') as HTMLInputElement;
    expect(el.type).toBe('range');
    expect(el.labels?.[0]?.textContent).toBe('Pain');
    const pain = await loader.getHarness(CpuiScaleHarness.with({ selector: '#pain' }));
    expect(await pain.getMin()).toBe(0);
    expect(await pain.getMax()).toBe(10);
  });

  it('binds through Angular forms, fills the trough and reflects aria-invalid', async () => {
    const { host, loader } = setup();
    const pain = await loader.getHarness(CpuiScaleHarness.with({ selector: '#pain' }));
    expect(await pain.getValue()).toBe(3);
    expect(await pain.getFill()).toBeCloseTo(0.3);
    await pain.setValue(0);
    expect(host.pain.value).toBe(0);
    expect(await pain.isInvalid()).toBe(true);
    host.pain.setValue(8);
    expect(await pain.getValue()).toBe(8);
    expect(await pain.getFill()).toBeCloseTo(0.8);
    expect(await pain.isInvalid()).toBe(false);
  });

  // gtkrange.c update_zoom_state: Shift-drag moves at a quarter of the pointer's speed.
  it('fine-tunes on Shift-drag: a quarter of the speed, .fine-tune while dragging', () => {
    const { fixture, host } = setup();
    const el = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#pain')!;
    el.getBoundingClientRect = () => ({ width: 200, height: 18 }) as DOMRect;
    const pointer = (type: string, clientX: number, shiftKey = false) =>
      el.dispatchEvent(new MouseEvent(type, { clientX, shiftKey, button: 0, bubbles: true, cancelable: true }));
    const changes: Event[] = [];
    el.addEventListener('change', (e) => changes.push(e));

    pointer('pointerdown', 100); // no Shift: native behaviour, no fine-tune
    fixture.detectChanges();
    expect(el.classList).not.toContain('fine-tune');

    pointer('pointerdown', 100, true);
    fixture.detectChanges();
    expect(el.classList).toContain('fine-tune');
    pointer('pointermove', 180); // 80px of 200 → 4 at full speed, 1 at a quarter
    expect(host.pain.value).toBe(4);
    pointer('pointerup', 180);
    fixture.detectChanges();
    expect(el.classList).not.toContain('fine-tune');
    expect(changes.length).toBe(1);
  });

  it('draws the fill level and keeps the value within it (GtkRange:fill-level)', async () => {
    const { fixture, host, loader } = setup();
    const play = await loader.getHarness(CpuiScaleHarness.with({ selector: '#play' }));
    expect(await play.getFill()).toBeCloseTo(10 / 60);
    expect(await play.getFillLevel()).toBeCloseTo(0.5);
    // Past the level: clamped before forms see it.
    await play.setValue(45);
    expect(host.position.value).toBe(30);
    expect(await play.getValue()).toBe(30);
    // A lower level pulls the value back (gtk_range_set_fill_level).
    host.loaded.set(20.5);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.position.value).toBe(20);
    // Not restricting: the value can pass it.
    host.restrict.set(false);
    fixture.detectChanges();
    await play.setValue(45);
    expect(host.position.value).toBe(45);
    // No origin: no highlight.
    host.origin.set(false);
    fixture.detectChanges();
    expect(await play.getFill()).toBe(0);
    host.loaded.set(null);
    fixture.detectChanges();
    expect(await play.getFillLevel()).toBe(0);
  });

  it('binds [(value)]', async () => {
    const { host, loader } = setup();
    const volume = await loader.getHarness(CpuiScaleHarness.with({ label: 'Volume' }));
    expect(await volume.getValue()).toBe(50);
    expect(await volume.getFill()).toBeCloseTo(0.25);
    await volume.setValue(120.5);
    expect(host.volume()).toBe(120.5);
    host.volume.set(10);
    expect(await volume.getValue()).toBe(10);
  });

  it('marks orientation and disabled', async () => {
    const { loader } = setup();
    const level = await loader.getHarness(CpuiScaleHarness.with({ label: 'Level' }));
    expect(await level.getOrientation()).toBe('vertical');
    expect(await level.isDisabled()).toBe(true);
    expect(await (await level.host()).getAttribute('aria-orientation')).toBe('vertical');
  });
});

describe('CpuiScaleWrapper', () => {
  it('draws the value and the marks in range', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const wrapper = await loader.getHarness(CpuiScaleWrapperHarness);
    expect(await wrapper.getValueText()).toBe('50.0');
    expect(await wrapper.getMarkCount()).toBe(3);
    expect(await wrapper.getMarkLabels()).toEqual(['Off', 'Max']);
    await (await wrapper.getScale()).setValue(75);
    expect(await wrapper.getValueText()).toBe('75.0');
  });

  it('formats the value for the app locale', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const wrapper = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiScaleWrapperHarness);
    expect(await wrapper.getValueText()).toBe('50,0');
  });
});
