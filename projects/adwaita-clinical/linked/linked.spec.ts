// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwLinked } from './linked';
import { AdwLinkedHarness } from './testing/linked-harness';

@Component({
  imports: [AdwLinked],
  template: `
    <div adwLinked id="h" role="group" aria-label="Horizontal"><button>A</button><button>B</button></div>
    <div adwLinked [vertical]="vertical()" id="v"><button>A</button><button>B</button><button>C</button></div>
  `,
})
class Host {
  readonly vertical = signal(true);
}

describe('AdwLinked', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, loader };
  }

  it('adds the linked class and keeps the host semantics', async () => {
    const { fixture, loader } = await setup();
    const groups = await loader.getAllHarnesses(AdwLinkedHarness);
    expect(groups.length).toBe(2);
    const h = fixture.nativeElement.querySelector('#h') as HTMLElement;
    expect(h.classList.contains('linked')).toBe(true);
    expect(h.getAttribute('role')).toBe('group');
  });

  it('reflects the vertical input', async () => {
    const { fixture, loader } = await setup();
    const vertical = await loader.getHarness(AdwLinkedHarness.with({ vertical: true }));
    expect(await vertical.getChildCount()).toBe(3);
    fixture.componentInstance.vertical.set(false);
    expect(await vertical.isVertical()).toBe(false);
    expect((await loader.getAllHarnesses(AdwLinkedHarness.with({ vertical: true }))).length).toBe(0);
  });
});
