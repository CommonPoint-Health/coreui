// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwSpinner } from './spinner';
import { AdwSpinnerHarness } from './testing/spinner-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwSpinner],
  template: `
    <adw-spinner id="a" />
    <adw-spinner id="b" [size]="200" aria-label="Loading results" />
    <adw-spinner id="c" decorative />
  `,
})
class Host {}

describe('AdwSpinner', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a busy progress bar named "Loading" by default', async () => {
    const { fixture, loader } = setup();
    const el = fixture.nativeElement.querySelector('#a') as HTMLElement;
    expect(el.getAttribute('role')).toBe('progressbar');
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(await (await loader.getHarness(AdwSpinnerHarness.with({ selector: '#a' }))).getLabel()).toBe('Loading');
  });

  it('takes a label and clamps the size to 64px', async () => {
    const { fixture, loader } = setup();
    expect(await (await loader.getHarness(AdwSpinnerHarness.with({ selector: '#b' }))).getLabel()).toBe('Loading results');
    expect((fixture.nativeElement.querySelector('#b') as HTMLElement).style.getPropertyValue('--ac-spinner-size')).toBe('64px');
  });

  it('can be decorative', async () => {
    const { fixture, loader } = setup();
    expect(await (await loader.getHarness(AdwSpinnerHarness.with({ selector: '#c' }))).isDecorative()).toBe(true);
    expect((fixture.nativeElement.querySelector('#c') as HTMLElement).hasAttribute('role')).toBe(false);
  });
});
