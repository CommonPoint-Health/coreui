// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { hsvToRgb, parseHex, rgbToHsv, toHex } from './color';
import { CpuiColorButton } from './color-button';
import { CpuiColorChooser } from './color-chooser';
import { CpuiColorChooserHarness } from './testing/color-chooser-harness';
import { CpuiColorButtonHarness } from './testing/color-button-harness';

describe('colour maths', () => {
  it('parses and formats hex, round-trips HSV', () => {
    expect(toHex(parseHex('#3584e4')!)).toBe('#3584e4');
    expect(toHex(parseHex('fff')!)).toBe('#ffffff');
    expect(toHex(parseHex('#3584e480')!)).toBe('#3584e480');
    expect(parseHex('nope')).toBeNull();
    const c = parseHex('#c061cb')!;
    expect(toHex(hsvToRgb(rgbToHsv(c)))).toBe('#c061cb');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiColorChooser, CpuiColorButton, ReactiveFormsModule],
  template: `
    <cpui-color-chooser id="chooser" [(value)]="color" [(customColors)]="custom" />
    <button cpui-color-button id="button" aria-label="Tag colour" [formControl]="tag"></button>
  `,
})
class Host {
  readonly color = signal<string | null>('#3584e4');
  readonly custom = signal<string[]>([]);
  readonly tag = new FormControl<string | null>('#33d17a');
}

describe('CpuiColorChooser', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, chooser: () => loader.getHarness(CpuiColorChooserHarness) };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows GTK’s 45 named swatches as a radio group with the value checked', async () => {
    const { fixture, chooser } = setup();
    const c = await chooser();
    const labels = await c.getPaletteLabels();
    expect(labels.length).toBe(45);
    expect(labels[0]).toBe('Color: Very Light Blue');
    expect(labels[44]).toBe('Color: Black');
    expect(await c.getSelectedLabel()).toBe('Color: Blue');
    expect((fixture.nativeElement as HTMLElement).querySelector('.palette')!.getAttribute('role')).toBe('radiogroup');
  });

  it('chooses with a click and with arrows (columns are hues)', async () => {
    const { fixture, host, chooser } = setup();
    const c = await chooser();
    await c.selectSwatch('Very Dark Red');
    expect(host.color()).toBe('#a51d2d');
    const checked = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-checked="true"]')!;
    checked.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(host.color()).toBe('#613583'); // Very Dark Purple, next column
    checked.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    fixture.detectChanges();
    expect(host.color()).toBe('#813d9c'); // Dark Purple
  });

  it('adds a custom colour and edits it', async () => {
    const { host, chooser } = setup();
    const c = await chooser();
    await c.addCustom();
    expect(await c.isEditing()).toBe(true);
    expect(host.custom()).toEqual(['#3584e4']);
    await c.setHex('#ff0000');
    expect(host.color()).toBe('#ff0000');
    expect(host.custom()).toEqual(['#ff0000']);
    await c.pressPlaneKey(TestKey.DOWN_ARROW, { shift: true }); // value − 10 %
    expect(host.color()).toBe('#e60000');
  });

  it('draws translucent custom colours over a checkerboard', async () => {
    const { fixture, host, chooser } = setup();
    host.custom.set(['#e5a50a80', '#2190a4']);
    fixture.detectChanges();
    const c = await chooser();
    expect(await c.isTranslucent('Custom color 1')).toBe(true);
    expect(await c.isTranslucent('Custom color 2')).toBe(false);
  });

  it('customizes a palette colour from its context menu (a new custom colour)', async () => {
    const { host, chooser } = setup();
    const c = await chooser();
    await c.customize('Color: Purple');
    expect(await c.isEditing()).toBe(true);
    expect(host.color()).toBe('#9141ac');
    expect(host.custom()).toEqual(['#9141ac']);
    await c.setHex('#00ff00');
    expect(host.custom()).toEqual(['#00ff00']);
  });

  it('customizes the selected custom colour in place with Enter', async () => {
    const { fixture, host, chooser } = setup();
    host.custom.set(['#2190a4', '#e5a50a']);
    fixture.detectChanges();
    const c = await chooser();
    await c.pressEnterOn('Custom color 2'); // not selected: Enter chooses it (a button click)
    await c.selectSwatch('Custom color 2');
    expect(await c.isEditing()).toBe(false);
    await c.pressEnterOn('Custom color 2');
    expect(await c.isEditing()).toBe(true);
    await c.setHex('#ff0000');
    expect(host.custom()).toEqual(['#2190a4', '#ff0000']);
  });

  it('drags colours as hex and takes drops on custom swatches', () => {
    const { fixture, host } = setup();
    host.custom.set(['#2190a4', '#e5a50a']);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const purple = root.querySelector<HTMLElement>('[aria-label="Color: Purple"]')!;
    expect(purple.getAttribute('draggable')).toBe('true');
    const data: Record<string, string> = {};
    const start = new Event('dragstart', { bubbles: true });
    Object.defineProperty(start, 'dataTransfer', {
      value: { setData: (t: string, v: string) => (data[t] = v), effectAllowed: 'all' },
    });
    purple.dispatchEvent(start);
    expect(data).toEqual({ 'application/x-color': '#9141ac', 'text/plain': '#9141ac' });

    const target = root.querySelectorAll<HTMLElement>('.custom-swatches > button')[1]!;
    const fire = (type: string) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      const transfer = { types: Object.keys(data), dropEffect: 'none', getData: (t: string) => data[t] ?? '', files: [] };
      Object.defineProperty(e, 'dataTransfer', { value: transfer });
      target.dispatchEvent(e);
    };
    fire('dragenter');
    fixture.detectChanges();
    expect(target.hasAttribute('data-cpui-drop-active')).toBe(true);
    fire('drop');
    fixture.detectChanges();
    expect(host.custom()).toEqual(['#2190a4', '#9141ac']);
    // Palette swatches are drag sources only.
    expect(purple.hasAttribute('data-cpui-drop-active')).toBe(false);
  });
});

describe('CpuiColorButton', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows the colour, named for screen readers, and picks one in a dialog', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#button')!;
    const swatch = button.querySelector('[role=img]')!;
    expect(swatch.getAttribute('aria-label')).toBe('Red 20%, Green 82%, Blue 48%');
    expect(button.getAttribute('aria-describedby')).toBe(swatch.id);
    button.click();
    await fixture.whenStable();
    const host = document.querySelector('.cpui-dialog-host')!;
    // Named by the dialog title, which its header bar shows next to the close button.
    expect(host.getAttribute('aria-label')).toBe('Pick a Color');
    expect(host.querySelector('.cpui-header-bar .end button.close')!.getAttribute('aria-label')).toBe('Close');
    expect(host.querySelector('.cpui-header-bar .center .title')!.textContent).toBe('Pick a Color');
    host.querySelector<HTMLElement>('[aria-label="Color: Purple"]')!.click();
    await fixture.whenStable();
    [...host.querySelectorAll<HTMLButtonElement>('.buttons > button')].find((b) => b.textContent!.includes('Select'))!.click();
    await new Promise((r) => setTimeout(r, 30));
    expect(fixture.componentInstance.tag.value).toBe('#9141ac');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiColorChooser, CpuiColorButton, ReactiveFormsModule],
  template: `
    <cpui-color-chooser [formControl]="chosen" />
    <button cpui-color-button aria-label="Tag colour" [formControl]="tag"></button>
  `,
})
class InvalidHost {
  readonly chosen = new FormControl<string | null>(null, Validators.required);
  readonly tag = new FormControl<string | null>(null, Validators.required);
}

describe('CpuiColorChooser and CpuiColorButton validity', () => {
  it('set aria-invalid once the invalid control is touched', async () => {
    const fixture = TestBed.createComponent(InvalidHost);
    fixture.detectChanges();
    const chooser = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiColorChooserHarness);
    const button = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiColorButtonHarness);
    expect(await chooser.isInvalid()).toBe(false);
    expect(await button.isInvalid()).toBe(false);
    fixture.componentInstance.chosen.markAsTouched();
    fixture.componentInstance.tag.markAsTouched();
    expect(await chooser.isInvalid()).toBe(true);
    expect(await button.isInvalid()).toBe(true);
    expect(await button.getColorDescription()).toBeNull();
    fixture.componentInstance.tag.disable();
    expect(await button.isDisabled()).toBe(true);
  });

  it('follows control.disable(): every swatch is disabled and a click chooses nothing', async () => {
    const fixture = TestBed.createComponent(InvalidHost);
    fixture.detectChanges();
    const chooser = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiColorChooserHarness);
    fixture.componentInstance.chosen.disable();
    expect(await chooser.isDisabled()).toBe(true);
    await chooser.selectSwatch((await chooser.getPaletteLabels())[0]!);
    expect(fixture.componentInstance.chosen.value).toBeNull();
  });
});
