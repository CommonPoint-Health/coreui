// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { NumberText } from './number-format';
import { CpuiSpinButton } from './spin-button';
import { CpuiSpinButtonHarness } from './testing/spin-button-harness';

registerLocaleData(localeDe);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSpinButton, ReactiveFormsModule],
  template: `
    <label for="qty">Quantity</label>
    <cpui-spin-button inputId="qty" [min]="0" [max]="10" [(value)]="qty" [disabled]="disabled()" [readonly]="readonly()" />
    <cpui-spin-button aria-label="Dose" [min]="0" [max]="5" [step]="0.5" [digits]="1" [formControl]="dose" />
    <cpui-spin-button aria-label="Hour" [min]="0" [max]="23" wrap [(value)]="hour" (wrapped)="wraps = wraps + 1" />
    <cpui-spin-button aria-label="Snap" [min]="0" [max]="100" [step]="5" snapToTicks [(value)]="snap" />
  `,
})
class Host {
  readonly qty = signal<number | null>(3);
  readonly hour = signal<number | null>(23);
  readonly snap = signal<number | null>(10);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly dose = new FormControl<number | null>(null, Validators.required);
  wraps = 0;
}

describe('CpuiSpinButton', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }
  const get = (loader: ReturnType<typeof setup>['loader'], selector: string) =>
    loader.getHarness(CpuiSpinButtonHarness.with({ selector }));

  it('exposes a spinbutton labelled by its <label>', async () => {
    const { fixture } = setup();
    const text = fixture.nativeElement.querySelector('#qty') as HTMLInputElement;
    expect(text.getAttribute('role')).toBe('spinbutton');
    expect(text.labels?.[0]?.textContent).toBe('Quantity');
    expect(text.getAttribute('aria-valuenow')).toBe('3');
    expect(text.getAttribute('aria-valuemin')).toBe('0');
    expect(text.getAttribute('aria-valuemax')).toBe('10');
    // Labels move to the text field.
    const dose = fixture.nativeElement.querySelectorAll('cpui-spin-button')[1] as HTMLElement;
    expect(dose.hasAttribute('aria-label')).toBe(false);
    expect(dose.querySelector('input')!.getAttribute('aria-label')).toBe('Dose');
  });

  it('steps with the keys and clamps at the limits', async () => {
    const { host, loader } = setup();
    const qty = await loader.getHarness(CpuiSpinButtonHarness.with({ selector: 'cpui-spin-button:first-of-type' }));
    await qty.press('up');
    expect(host.qty()).toBe(4);
    await qty.press('down');
    await qty.press('down');
    expect(host.qty()).toBe(2);
    await qty.press('pageUp');
    expect(host.qty()).toBe(10);
    expect(await qty.canIncrease()).toBe(false);
    await qty.press('ctrlHome');
    expect(host.qty()).toBe(0);
    expect(await qty.canDecrease()).toBe(false);
    await qty.press('ctrlEnd');
    expect(host.qty()).toBe(10);
  });

  it('readonly: shows the value but neither keys nor buttons change it', async () => {
    const { fixture, host, loader } = setup();
    host.readonly.set(true);
    fixture.detectChanges();
    const qty = await get(loader, 'cpui-spin-button:first-of-type');
    expect(await qty.isReadonly()).toBe(true);
    expect(await qty.isDisabled()).toBe(false);
    await qty.press('up');
    expect(host.qty()).toBe(3);
    expect(await qty.canIncrease()).toBe(false);
    expect(await qty.canDecrease()).toBe(false);
  });

  it('steps with the buttons', async () => {
    const { host, loader } = setup();
    const qty = await get(loader, 'cpui-spin-button:first-of-type');
    await qty.increase();
    expect(host.qty()).toBe(4);
    await qty.decrease();
    expect(host.qty()).toBe(3);
  });

  it('applies typed text: clamps, reverts non-numbers, allows empty', async () => {
    const { host, loader } = setup();
    const qty = await get(loader, 'cpui-spin-button:first-of-type');
    await qty.setText('7');
    expect(host.qty()).toBe(7);
    await qty.setText('42');
    expect(host.qty()).toBe(10);
    expect(await qty.getText()).toBe('10');
    await qty.setText('abc');
    expect(host.qty()).toBe(10);
    expect(await qty.getText()).toBe('10');
    await qty.setText('');
    expect(host.qty()).toBeNull();
  });

  it('formats digits, snaps, and works as a form control with aria-invalid', async () => {
    const { host, loader } = setup();
    const dose = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Dose' }));
    await dose.focus();
    await dose.blur();
    expect(await dose.isInvalid()).toBe(true);
    await dose.press('up');
    expect(host.dose.value).toBe(0.5);
    expect(await dose.getText()).toBe('0.5');
    expect(await dose.isInvalid()).toBe(false);
    host.dose.setValue(2);
    expect(await dose.getText()).toBe('2.0');
    host.dose.disable();
    expect(await dose.isDisabled()).toBe(true);

    const snap = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Snap' }));
    await snap.setText('23');
    expect(host.snap()).toBe(25);
  });

  it('wraps from one limit to the other only from the limit itself', async () => {
    const { host, loader } = setup();
    const hour = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Hour' }));
    expect(await hour.canIncrease()).toBe(true);
    await hour.press('up');
    expect(host.hour()).toBe(0);
    expect(host.wraps).toBe(1);
    await hour.press('down');
    expect(host.hour()).toBe(23);
    host.hour.set(20);
    await hour.press('pageUp');
    expect(host.hour()).toBe(23);
    expect(host.wraps).toBe(2);
  });

  it('does nothing while disabled', async () => {
    const { host, loader } = setup();
    host.disabled.set(true);
    const qty = await get(loader, 'cpui-spin-button:first-of-type');
    expect(await qty.isDisabled()).toBe(true);
    expect(await qty.canIncrease()).toBe(false);
  });

  it('uses the app locale for decimals', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    const { host, loader } = setup();
    const dose = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Dose' }));
    host.dose.setValue(1.5);
    expect(await dose.getText()).toBe('1,5');
    await dose.setText('2,5');
    expect(host.dose.value).toBe(2.5);
  });
});

/** Minutes since midnight as "HH:MM" (custom parse / format). */
const timeParse = (text: string): number | null => {
  if (!text.trim()) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  return m && +m[1]! < 24 && +m[2]! < 60 ? +m[1]! * 60 + +m[2]! : NaN;
};
const timeFormat = (v: number): string =>
  `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSpinButton, ReactiveFormsModule],
  template: `
    <cpui-spin-button aria-label="Time" [min]="0" [max]="1439" [step]="15" wrap
                     [parse]="parse" [format]="format" [formControl]="time" />
    <cpui-spin-button aria-label="Fallback" [parse]="fallback" [(value)]="plain" />
  `,
})
class CustomHost {
  readonly parse = timeParse;
  readonly format = timeFormat;
  readonly fallback = (text: string) => (text === 'ten' ? 10 : undefined);
  readonly time = new FormControl<number | null>(510);
  readonly plain = signal<number | null>(1);
}

describe('CpuiSpinButton custom parse and format', () => {
  function setup() {
    const fixture = TestBed.createComponent(CustomHost);
    fixture.detectChanges();
    return { host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture), fixture };
  }

  it('shows and reads out the formatted text', async () => {
    const { host, loader, fixture } = setup();
    const time = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Time' }));
    expect(await time.getText()).toBe('08:30');
    expect(await time.getValueText()).toBe('08:30');
    expect(await time.getValue()).toBe(510);
    await time.press('up');
    expect(host.time.value).toBe(525);
    expect(await time.getText()).toBe('08:45');
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('inputmode')).toBe('text');
    // Sized from the formatted limits ("23:59").
    expect(input.style.getPropertyValue('--cpui-spin-chars')).toBe('5');
  });

  it('parses typed text, reverts invalid text, keeps empty as null', async () => {
    const { host, loader } = setup();
    const time = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Time' }));
    await time.setText('14:05');
    expect(host.time.value).toBe(845);
    expect(await time.getText()).toBe('14:05');
    await time.setText('25:00');
    expect(host.time.value).toBe(845);
    expect(await time.getText()).toBe('14:05');
    await time.setText('');
    expect(host.time.value).toBeNull();
    expect(await time.getValueText()).toBeNull();
  });

  it('falls back to number parsing when parse returns undefined', async () => {
    const { host, loader } = setup();
    const plain = await loader.getHarness(CpuiSpinButtonHarness.with({ label: 'Fallback' }));
    await plain.setText('ten');
    expect(host.plain()).toBe(10);
    await plain.setText('4');
    expect(host.plain()).toBe(4);
  });
});

describe('NumberText', () => {
  it('parses locale text', () => {
    const fr = new NumberText('fr', 2);
    expect(fr.toText(1234.5)).toBe('1234,50');
    expect(fr.parse('1 234,5')).toBe(1234.5);
    expect(fr.parse('−3,25')).toBe(-3.25);
    expect(fr.parse('12a')).toBeNaN();
    expect(fr.parse('  ')).toBeNull();
  });
});
