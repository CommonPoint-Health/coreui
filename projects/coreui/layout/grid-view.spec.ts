// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiGridView, CpuiGridViewItem, GridViewSelectionMode } from './grid-view';
import { CpuiGridViewHarness } from './testing/grid-view-harness';

const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
    step(n);
  });

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiGridView, CpuiGridViewItem, Dir],
  template: `
    <div [dir]="dir()">
      <cpui-grid-view [items]="items" [minColumns]="3" [maxColumns]="3" [itemHeight]="40" aria-label="Beds"
                     [selectionMode]="mode()" [(selection)]="selection" (itemActivated)="activated.push($event)"
                     [singleClickActivate]="singleClick()" [loading]="loading()"
                     style="display: block; block-size: 200px; inline-size: 300px">
        <ng-template cpuiGridViewItem let-bed let-i="index">Bed {{ bed }}</ng-template>
      </cpui-grid-view>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<GridViewSelectionMode>('single');
  readonly items = Array.from({ length: 1000 }, (_, i) => i + 1);
  readonly selection = signal<readonly number[]>([]);
  readonly activated: number[] = [];
  readonly singleClick = signal(false);
  readonly loading = signal(false);
}

describe('CpuiGridView', () => {
  async function setup(mode: GridViewSelectionMode = 'single') {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.mode.set(mode);
    fixture.detectChanges();
    await frames();
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, grid: () => loader.getHarness(CpuiGridViewHarness) };
  }

  it('is an APG grid that renders only some rows and counts all of them', async () => {
    const { fixture, grid } = await setup();
    const g = await grid();
    expect(await g.getRowCount()).toBe(334);
    expect(await g.getColumnCount()).toBe(3);
    const items = await g.getRenderedItems();
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThan(100);
    expect(await items[0]!.getText()).toBe('Bed 1');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.cpui-grid-view-row')!.getAttribute('role')).toBe('row');
    expect(el.querySelector('.cpui-grid-view-row')!.getAttribute('aria-rowindex')).toBe('1');
    expect(el.querySelectorAll('[tabindex="0"]').length).toBe(1);
  });

  it('moves in two dimensions, selection following focus in single mode', async () => {
    const { host, grid } = await setup();
    const [first] = await (await grid()).getRenderedItems();
    await first!.focus();
    await first!.press(TestKey.RIGHT_ARROW);
    await frames();
    expect(host.selection()).toEqual([2]);
    const focused = await (await grid()).getFocusedItem();
    expect(await focused!.getIndex()).toBe(1);
    await focused!.press(TestKey.DOWN_ARROW);
    await frames();
    expect(host.selection()).toEqual([5]);
    const end = (await (await grid()).getFocusedItem())!;
    await end.press(TestKey.END);
    await frames();
    expect(await (await (await grid()).getFocusedItem())!.getIndex()).toBe(5);
    await (await (await grid()).getFocusedItem())!.press(TestKey.ENTER);
    expect(host.activated).toEqual([5]);
  });

  it('keeps fast key presses made before the target cell renders', async () => {
    const { fixture, host, grid } = await setup();
    const [first] = await (await grid()).getRenderedItems();
    await first!.focus();
    await first!.press(TestKey.END, { control: true });
    // Item 1000 is not rendered yet; the next presses still reach the first cell.
    const cell = fixture.nativeElement.querySelector('.cpui-grid-view-child[data-cpui-index="0"]') as HTMLElement;
    for (let i = 0; i < 2; i++) {
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    }
    fixture.detectChanges();
    expect(host.selection()).toEqual([998]);
  });

  it('activates on a double click, or on a single click with hover selection (single-click-activate)', async () => {
    const { fixture, host, grid } = await setup();
    const items = await (await grid()).getRenderedItems();
    await items[1]!.click();
    expect(host.activated).toEqual([]);
    await items[1]!.doubleClick();
    expect(host.activated).toEqual([1]);
    await items[3]!.hover();
    expect(host.selection()).toEqual([2]);
    host.singleClick.set(true);
    fixture.detectChanges();
    await items[3]!.hover();
    expect(host.selection()).toEqual([4]);
    await items[4]!.click();
    expect(host.selection()).toEqual([5]);
    expect(host.activated).toEqual([1, 4]);
    await items[4]!.doubleClick();
    expect(host.activated).toEqual([1, 4]);
  });

  it('mirrors Left / Right in RTL', async () => {
    const { fixture, grid } = await setup('none');
    fixture.componentInstance.dir.set('rtl');
    fixture.detectChanges();
    const [first] = await (await grid()).getRenderedItems();
    await first!.focus();
    await first!.press(TestKey.LEFT_ARROW);
    await frames();
    expect(await (await (await grid()).getFocusedItem())!.getIndex()).toBe(1);
  });

  it('selects ranges and toggles in multiple mode', async () => {
    const { host, grid } = await setup('multiple');
    const items = await (await grid()).getRenderedItems();
    await items[0]!.click();
    await items[4]!.click({ shift: true });
    expect(host.selection()).toEqual([1, 2, 3, 4, 5]);
    await items[2]!.click({ control: true });
    expect(host.selection()).toEqual([1, 2, 4, 5]);
    await items[0]!.press('a', { control: true });
    expect(host.selection().length).toBe(1000);
  });

  it('loading: placeholder tiles instead of the items, aria-busy (decision 0066)', async () => {
    const { fixture, host, grid } = await setup();
    host.loading.set(true);
    fixture.detectChanges();
    await frames();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const placeholders = el.querySelector('.cpui-grid-view-placeholders')!;
    expect(placeholders.getAttribute('aria-hidden')).toBe('true');
    expect(placeholders.querySelectorAll('cpui-skeleton').length).toBe(9);
    expect(el.querySelector('[role="grid"]')!.getAttribute('aria-busy')).toBe('true');
    expect((await (await grid()).getRenderedItems()).length).toBe(0);
    host.loading.set(false);
    fixture.detectChanges();
    await frames();
    fixture.detectChanges();
    expect(el.querySelector('.cpui-grid-view-placeholders')).toBeNull();
    expect((await (await grid()).getRenderedItems()).length).toBeGreaterThan(0);
  });
});
