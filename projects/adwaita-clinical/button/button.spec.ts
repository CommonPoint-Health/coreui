// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwButton, AdwToggleButton, ButtonVariant } from './button';
import { AdwButtonContent } from './button-content';
import { AdwButtonContentHarness, AdwButtonHarness, AdwToggleButtonHarness } from './testing/button-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwButton, AdwButtonContent, AdwIcon],
  template: `
    <button adw-button id="text" [variant]="variant()" [disabled]="disabled()" (click)="clicks.set(clicks() + 1)">
      Save
    </button>
    <button adw-button id="icon" flat circular aria-label="Search"><adw-icon name="system-search-symbolic" /></button>
    <button adw-button id="content" pill type="submit">
      <adw-button-content iconName="document-open-symbolic" label="Open" canShrink />
    </button>
    <a adw-button id="link" href="#x" [disabled]="disabled()" (click)="linkClicks.set(linkClicks() + 1)">Help</a>
  `,
})
class ButtonHost {
  readonly variant = signal<ButtonVariant>('default');
  readonly disabled = signal(false);
  readonly clicks = signal(0);
  readonly linkClicks = signal(0);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwToggleButton, ReactiveFormsModule],
  template: `
    <button adw-toggle-button id="model" [(active)]="bold">Bold</button>
    <button adw-toggle-button id="form" [formControl]="control">Italic</button>
  `,
})
class ToggleHost {
  readonly bold = signal(false);
  readonly control = new FormControl(true, { nonNullable: true });
}

describe('AdwButton', () => {
  function setup() {
    const fixture = TestBed.createComponent(ButtonHost);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('keeps native semantics and defaults to type="button"', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#text')!.getAttribute('type')).toBe('button');
    expect(el.querySelector('#content')!.getAttribute('type')).toBe('submit');
    expect(el.querySelector('#link')!.hasAttribute('type')).toBe(false);
  });

  it('maps inputs to libadwaita style classes', async () => {
    const { host, loader } = setup();
    const save = await loader.getHarness(AdwButtonHarness.with({ text: 'Save' }));
    expect(await save.getVariant()).toBe('default');
    host.variant.set('suggested');
    expect(await save.getVariant()).toBe('suggested');
    host.variant.set('destructive');
    expect(await save.getVariant()).toBe('destructive');
    expect(await save.hasStyleClass('suggested-action')).toBe(false);

    const icon = await loader.getHarness(AdwButtonHarness.with({ selector: '#icon' }));
    expect(await icon.hasStyleClass('flat')).toBe(true);
    expect(await icon.hasStyleClass('circular')).toBe(true);
  });

  it('picks text / image / image-text from the content, as GTK does', async () => {
    const { loader } = setup();
    const text = await loader.getHarness(AdwButtonHarness.with({ selector: '#text' }));
    const icon = await loader.getHarness(AdwButtonHarness.with({ selector: '#icon' }));
    const content = await loader.getHarness(AdwButtonHarness.with({ selector: '#content' }));
    expect(await text.hasStyleClass('text-button')).toBe(true);
    expect(await icon.hasStyleClass('image-button')).toBe(true);
    expect(await icon.hasStyleClass('text-button')).toBe(false);
    expect(await content.hasStyleClass('image-text-button')).toBe(true);
  });

  it('disables a native button', async () => {
    const { host, loader } = setup();
    const save = await loader.getHarness(AdwButtonHarness.with({ text: 'Save' }));
    await save.click();
    expect(host.clicks()).toBe(1);
    host.disabled.set(true);
    expect(await save.isDisabled()).toBe(true);
    expect((await loader.getAllHarnesses(AdwButtonHarness.with({ disabled: true }))).length).toBe(2);
  });

  it('disables a link with aria-disabled, removes it from the tab order and blocks activation', async () => {
    const { fixture, host, loader } = setup();
    const link = await loader.getHarness(AdwButtonHarness.with({ selector: '#link' }));
    await link.click();
    expect(host.linkClicks()).toBe(1);
    host.disabled.set(true);
    fixture.detectChanges();
    const a = fixture.nativeElement.querySelector('#link') as HTMLAnchorElement;
    expect(a.getAttribute('aria-disabled')).toBe('true');
    expect(a.getAttribute('tabindex')).toBe('-1');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(host.linkClicks()).toBe(1);
  });
});

describe('AdwButtonContent', () => {
  it('renders the icon and label and reflects canShrink', async () => {
    const fixture = TestBed.createComponent(ButtonHost);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const content = await loader.getHarness(AdwButtonContentHarness.with({ label: 'Open' }));
    expect(await content.getIconName()).toBe('document-open-symbolic');
    expect(await content.canShrink()).toBe(true);
    const label = fixture.nativeElement.querySelector('.adw-button-content-label') as HTMLElement;
    expect(label.title).toBe('Open');
    // The icon is decorative: the label is the accessible name.
    expect(fixture.nativeElement.querySelector('#content .adw-icon').getAttribute('aria-hidden')).toBe('true');
  });
});

describe('AdwToggleButton', () => {
  function setup() {
    const fixture = TestBed.createComponent(ToggleHost);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('toggles aria-pressed and the active model on click', async () => {
    const { host, loader } = setup();
    const bold = await loader.getHarness(AdwToggleButtonHarness.with({ text: 'Bold' }));
    expect(await bold.isActive()).toBe(false);
    await bold.toggle();
    expect(await bold.isActive()).toBe(true);
    expect(host.bold()).toBe(true);
    host.bold.set(false);
    expect(await bold.isActive()).toBe(false);
  });

  it('is not found by the plain button harness', async () => {
    const { loader } = setup();
    expect((await loader.getAllHarnesses(AdwButtonHarness)).length).toBe(0);
    expect((await loader.getAllHarnesses(AdwToggleButtonHarness.with({ active: true }))).length).toBe(1);
  });

  it('works as a form control', async () => {
    const { host, loader } = setup();
    const italic = await loader.getHarness(AdwToggleButtonHarness.with({ text: 'Italic' }));
    expect(await italic.isActive()).toBe(true);
    await italic.toggle();
    expect(host.control.value).toBe(false);
    expect(host.control.dirty).toBe(true);
    await italic.blur();
    expect(host.control.touched).toBe(true);
    host.control.setValue(true);
    expect(await italic.isActive()).toBe(true);
    host.control.disable();
    expect(await italic.isDisabled()).toBe(true);
    await italic.toggle();
    expect(host.control.value).toBe(true);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwToggleButton, ReactiveFormsModule],
  template: `<button adw-toggle-button [formControl]="consent">I agree</button>`,
})
class InvalidToggleHost {
  readonly consent = new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue });
}

describe('AdwToggleButton validity', () => {
  it('sets aria-invalid once the invalid control is touched', async () => {
    const fixture = TestBed.createComponent(InvalidToggleHost);
    fixture.detectChanges();
    const toggle = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwToggleButtonHarness);
    expect(await toggle.isInvalid()).toBe(false);
    fixture.componentInstance.consent.markAsTouched();
    expect(await toggle.isInvalid()).toBe(true);
    await toggle.toggle();
    expect(await toggle.isInvalid()).toBe(false);
  });
});
