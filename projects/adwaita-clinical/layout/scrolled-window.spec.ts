// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwScrolledWindow, type UndershootEdge } from './scrolled-window';
import { AdwScrolledWindowHarness } from './testing/scrolled-window-harness';

@Component({
  imports: [AdwScrolledWindow],
  template: `
    <div adwScrolledWindow id="a" undershoot="bottom top"></div>
    <div adwScrolledWindow id="b" [undershoot]="edges()"></div>
    <div adwScrolledWindow id="c"></div>
  `,
})
class Host {
  readonly edges = signal<readonly UndershootEdge[]>(['end']);
}

describe('AdwScrolledWindow', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('sets the undershoot classes from a string or a list', async () => {
    const { fixture, loader } = setup();
    const harness = (id: string) => loader.getHarness(AdwScrolledWindowHarness.with({ selector: `#${id}` }));
    expect(await (await harness('a')).getUndershoot()).toEqual(['top', 'bottom']);
    expect(await (await harness('b')).getUndershoot()).toEqual(['end']);
    expect(await (await harness('c')).getUndershoot()).toEqual([]);
    fixture.componentInstance.edges.set(['start', 'top']);
    fixture.detectChanges();
    expect(await (await harness('b')).getUndershoot()).toEqual(['top', 'start']);
  });

  it('is a scroll container with the Adwaita class', () => {
    const { fixture } = setup();
    expect((fixture.nativeElement as HTMLElement).querySelector('#c')!.classList).toContain('adw-scrolled-window');
  });
});
