// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiLinked } from './linked';
import { CpuiLinkedHarness } from './testing/linked-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiLinked],
  template: `
    <div cpuiLinked id="h" role="group" aria-label="Horizontal"><button>A</button><button>B</button></div>
    <div cpuiLinked [orientation]="orientation()" id="v"><button>A</button><button>B</button><button>C</button></div>
  `,
})
class Host {
  readonly orientation = signal<'horizontal' | 'vertical'>('vertical');
}

describe('CpuiLinked', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, loader };
  }

  it('adds the linked class and keeps the host semantics', async () => {
    const { fixture, loader } = await setup();
    const groups = await loader.getAllHarnesses(CpuiLinkedHarness);
    expect(groups.length).toBe(2);
    const h = fixture.nativeElement.querySelector('#h') as HTMLElement;
    expect(h.getAttribute('role')).toBe('group');
  });

  it('reflects the orientation input', async () => {
    const { fixture, loader } = await setup();
    const vertical = await loader.getHarness(CpuiLinkedHarness.with({ orientation: 'vertical' }));
    expect(await vertical.getChildCount()).toBe(3);
    fixture.componentInstance.orientation.set('horizontal');
    expect(await vertical.getOrientation()).toBe('horizontal');
    expect((await loader.getAllHarnesses(CpuiLinkedHarness.with({ orientation: 'vertical' }))).length).toBe(0);
  });
});
