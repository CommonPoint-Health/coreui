// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, LOCALE_ID, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwProgressBar } from './progress-bar';
import { AdwProgressBarHarness } from './testing/progress-bar-harness';

registerLocaleData(localeDe);

@Component({
  imports: [AdwProgressBar],
  template: `
    <adw-progress-bar aria-label="Upload" [fraction]="fraction()" showText [text]="text()" />
    <adw-progress-bar aria-label="Loading" indeterminate />
  `,
})
class Host {
  readonly fraction = signal(0.42);
  readonly text = signal<string | null>(null);
}

describe('AdwProgressBar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a progressbar with a percentage', async () => {
    const { fixture, host, loader } = setup();
    const el = fixture.nativeElement.querySelector('adw-progress-bar') as HTMLElement;
    expect(el.getAttribute('role')).toBe('progressbar');
    const upload = await loader.getHarness(AdwProgressBarHarness.with({ label: 'Upload' }));
    expect(await upload.getValue()).toBe(42);
    expect(await upload.getText()).toBe('42%');
    host.fraction.set(2);
    expect(await upload.getValue()).toBe(100);
  });

  it('shows custom text as the value text', async () => {
    const { fixture, host, loader } = setup();
    host.text.set('3 of 7 files');
    const upload = await loader.getHarness(AdwProgressBarHarness.with({ label: 'Upload' }));
    expect(await upload.getText()).toBe('3 of 7 files');
    expect((fixture.nativeElement.querySelector('adw-progress-bar') as HTMLElement).getAttribute('aria-valuetext')).toBe('3 of 7 files');
  });

  it('drops the value in indeterminate mode and sets aria-busy', async () => {
    const { loader } = setup();
    const loading = await loader.getHarness(AdwProgressBarHarness.with({ label: 'Loading' }));
    expect(await loading.isIndeterminate()).toBe(true);
    expect(await loading.getValue()).toBeNull();
  });

  it('formats the percentage for the app locale', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    const { loader } = setup();
    expect(await (await loader.getHarness(AdwProgressBarHarness.with({ label: 'Upload' }))).getText()).toBe('42\u00a0%');
  });
});
