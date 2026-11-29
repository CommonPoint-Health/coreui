// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwLayout, AdwLayoutChild, AdwLayoutSlot, AdwMultiLayoutView } from './multi-layout-view';
import { AdwMultiLayoutViewHarness } from './testing/multi-layout-view-harness';

let created = 0;

@Component({ selector: 'test-counter', template: '<input class="field" />' })
class Counter {
  constructor() {
    created++;
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwMultiLayoutView, AdwLayout, AdwLayoutSlot, AdwLayoutChild, Counter],
  template: `
    <adw-multi-layout-view [(layoutName)]="name">
      <ng-template adwLayout="wide">
        <div class="wide">
          <aside><adw-layout-slot slotId="sidebar" /></aside>
          <main><adw-layout-slot slotId="content" /></main>
        </div>
      </ng-template>
      <ng-template adwLayout="narrow">
        <div class="narrow">
          <main><adw-layout-slot slotId="content" /></main>
          <footer><adw-layout-slot slotId="sidebar" /></footer>
        </div>
      </ng-template>
      <ng-template adwLayout="content-only">
        <adw-layout-slot slotId="content" />
      </ng-template>
      <ng-template adwLayoutChild="sidebar"><test-counter />Sidebar</ng-template>
      <ng-template adwLayoutChild="content">Content {{ label() }}</ng-template>
    </adw-multi-layout-view>
  `,
})
class Host {
  readonly name = signal<string | null>(null);
  readonly label = signal('one');
}

async function setup() {
  created = 0;
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const view = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwMultiLayoutViewHarness);
  return { fixture, host: fixture.componentInstance, view, el: fixture.nativeElement as HTMLElement };
}

describe('AdwMultiLayoutView', () => {
  it('shows the first layout when no name is set, with each child in its slot', async () => {
    const { view, el } = await setup();
    expect(await view.getLayoutName()).toBe('wide');
    expect(await view.getSlotIds()).toEqual(['sidebar', 'content']);
    expect(el.querySelector('aside')!.textContent).toContain('Sidebar');
    expect(el.querySelector('main')!.textContent).toContain('Content one');
  });

  it('moves children to the new layout without creating them again', async () => {
    const { fixture, host, view, el } = await setup();
    const input = el.querySelector<HTMLInputElement>('.field')!;
    input.value = 'typed';
    host.name.set('narrow');
    fixture.detectChanges();
    expect(await view.getLayoutName()).toBe('narrow');
    expect(await view.getSlotIds()).toEqual(['content', 'sidebar']);
    expect(el.querySelector('footer')!.textContent).toContain('Sidebar');
    expect(el.querySelector('.field')).toBe(input);
    expect(input.value).toBe('typed');
    expect(created).toBe(1);
  });

  it('keeps a child the layout has no slot for, and brings it back', async () => {
    const { fixture, host, el } = await setup();
    const input = el.querySelector<HTMLInputElement>('.field')!;
    host.name.set('content-only');
    fixture.detectChanges();
    expect(el.querySelector('.field')).toBeNull();
    expect(input.isConnected).toBe(false);
    host.name.set('wide');
    fixture.detectChanges();
    expect(el.querySelector('.field')).toBe(input);
    expect(created).toBe(1);
  });

  it('keeps bindings in moved children live', async () => {
    const { fixture, host, view } = await setup();
    host.name.set('narrow');
    fixture.detectChanges();
    host.label.set('two');
    fixture.detectChanges();
    expect(await view.getSlotText('content')).toContain('Content two');
  });

  it('restores focus inside a moved child', async () => {
    const { fixture, host, el } = await setup();
    const input = el.querySelector<HTMLInputElement>('.field')!;
    input.focus();
    expect(document.activeElement).toBe(input);
    host.name.set('narrow');
    fixture.detectChanges();
    expect(document.activeElement).toBe(input);
  });

  it('falls back to the first layout for an unknown name', async () => {
    const { fixture, host, view } = await setup();
    host.name.set('missing');
    fixture.detectChanges();
    expect(await view.getLayoutName()).toBe('wide');
  });
});
