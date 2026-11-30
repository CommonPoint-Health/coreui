// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiBottomSheet, CpuiBottomSheetBar, CpuiBottomSheetSheet } from './bottom-sheet';
import { CpuiBottomSheetHarness } from './testing/bottom-sheet-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBottomSheet, CpuiBottomSheetSheet, CpuiBottomSheetBar, CpuiHeaderBar],
  template: `
    <cpui-bottom-sheet [(open)]="open" [modal]="modal()" [canClose]="canClose()" [showDragHandle]="handle()"
                      aria-label="Orders" (closeAttempt)="attempts = attempts + 1">
      <main><button id="content-button">Content</button><cpui-header-bar id="content-bar" title="Main" /></main>
      <div cpuiBottomSheetSheet>
        <cpui-header-bar id="sheet-bar" title="Sheet" />
        <button id="sheet-button">Sign</button>
      </div>
      <div cpuiBottomSheetBar>3 orders to sign</div>
    </cpui-bottom-sheet>
  `,
})
class Host {
  readonly open = signal(false);
  readonly modal = signal(true);
  readonly canClose = signal(true);
  readonly handle = signal(true);
  attempts = 0;
}

describe('CpuiBottomSheet', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.autoDetectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows the bottom bar while closed; clicking it opens the sheet (a modal dialog)', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(CpuiBottomSheetHarness);
    expect(await sheet.isOpen()).toBe(false);
    expect(await sheet.isBottomBarShown()).toBe(true);
    const el = fixture.nativeElement as HTMLElement;
    const barButton = el.querySelector('.bottom-bar-button')!;
    expect(barButton.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(barButton.getAttribute('aria-labelledby')!)?.textContent).toBe('3 orders to sign');
    expect(el.querySelector('.sheet')!.getAttribute('role')).toBeNull();
    expect(el.querySelector('.sheet-page')!.hasAttribute('inert')).toBe(true);

    await sheet.clickBottomBar();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(await sheet.isContentBlocked()).toBe(true);
    const sheetEl = el.querySelector('.sheet')!;
    expect(sheetEl.getAttribute('role')).toBe('dialog');
    expect(sheetEl.getAttribute('aria-modal')).toBe('true');
    expect(sheetEl.getAttribute('aria-label')).toBe('Orders');
    expect(el.querySelector('.content')!.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.sheet-page')!.hasAttribute('inert')).toBe(false);
  });

  it('closes on Escape and on the dimming; focus moves in and back', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(CpuiBottomSheetHarness);
    const contentButton = fixture.nativeElement.querySelector('#content-button') as HTMLElement;
    contentButton.focus();
    host.open.set(true);
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('sheet-button');
    await sheet.pressEscape();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(contentButton);
    host.open.set(true);
    await fixture.whenStable();
    await sheet.clickDimming();
    expect(host.open()).toBe(false);
  });

  it('reports close attempts when it cannot close; non-modal leaves the content usable', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(CpuiBottomSheetHarness);
    host.canClose.set(false);
    host.open.set(true);
    await sheet.pressEscape();
    expect(host.open()).toBe(true);
    expect(host.attempts).toBe(1);
    host.modal.set(false);
    expect(await sheet.isContentBlocked()).toBe(false);
    expect(fixture.nativeElement.querySelector('.content').hasAttribute('inert')).toBe(false);
    expect(fixture.nativeElement.querySelector('.sheet').getAttribute('aria-modal')).toBeNull();
  });

  it('header bars in the sheet hide their title while the drag handle shows', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(CpuiBottomSheetHarness);
    host.open.set(true);
    const el = fixture.nativeElement as HTMLElement;
    expect(await sheet.hasDragHandle()).toBe(true);
    expect(el.querySelector('#sheet-bar .title')).toBeNull();
    expect(el.querySelector('#content-bar .title')?.textContent).toBe('Main');
    host.handle.set(false);
    fixture.detectChanges();
    expect(el.querySelector('#sheet-bar .title')?.textContent).toBe('Sheet');
    expect(el.querySelector('.drag-handle')).toBeNull();
  });
});

/** A touch event as the sheet sees it (jsdom has no TouchEvent). */
function touch(target: Element, type: string, y: number, time: number, x = 100): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const point = { identifier: 1, clientX: x, clientY: y, target };
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' || type === 'touchcancel' ? [] : [point] },
    changedTouches: { value: [point] },
    timeStamp: { value: time },
  });
  target.dispatchEvent(event);
  return event;
}

describe('CpuiBottomSheet touch swipes (anywhere on the sheet)', () => {
  function openSheet() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.autoDetectChanges();
    const host = fixture.componentInstance;
    host.open.set(true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    Object.defineProperty(el.querySelector('.sheet-page'), 'offsetHeight', { value: 400, configurable: true });
    // A first move past the tracker's 16 px threshold, then `to` px further: the sheet follows by `to`.
    const swipe = (from: Element, to: number, end = 'touchend') => {
      const lead = Math.sign(to) * 20;
      touch(from, 'touchstart', 100, 0);
      const move = touch(from, 'touchmove', 100 + lead, 10);
      touch(from, 'touchmove', 100 + lead + to, 50);
      fixture.detectChanges();
      const during = el.querySelector<HTMLElement>('.sheet')!.style.getPropertyValue('--cpui-bottom-sheet-drag');
      touch(from, end, 100 + lead + to, 50);
      fixture.detectChanges();
      return { move, during };
    };
    return { fixture, host, el, swipe };
  }

  it('closes on a swipe down from the sheet content', () => {
    const { host, el, swipe } = openSheet();
    const { move, during } = swipe(el.querySelector('#sheet-button')!, 200);
    expect(move.defaultPrevented).toBe(true);
    expect(during).toBe('200px');
    expect(host.open()).toBe(false);
  });

  it('leaves upward moves, scrolled content and cancelled touches alone', () => {
    const { host, el, swipe } = openSheet();
    const button = el.querySelector('#sheet-button')!;
    expect(swipe(button, -80).move.defaultPrevented).toBe(false);
    const scroller = button.parentElement!;
    Object.defineProperty(scroller, 'scrollTop', { value: 30, configurable: true });
    expect(swipe(button, 200).move.defaultPrevented).toBe(false);
    Object.defineProperty(scroller, 'scrollTop', { value: 0, configurable: true });
    swipe(button, 200, 'touchcancel');
    expect(host.open()).toBe(true);
  });

  it('does not swipe while it cannot close', () => {
    const { fixture, host, el, swipe } = openSheet();
    host.canClose.set(false);
    fixture.detectChanges();
    expect(swipe(el.querySelector('#sheet-button')!, 200).move.defaultPrevented).toBe(false);
    expect(host.attempts).toBe(0);
    expect(host.open()).toBe(true);
  });

  it('a mouse drags the handle only; a short slow drag springs back', () => {
    const { fixture, host, el } = openSheet();
    const mouse = (from: Element, ys: number[], dt: number) => {
      const send = (type: string, y: number, time: number) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 100, clientY: y });
        Object.defineProperties(event, { pointerId: { value: 3 }, pointerType: { value: 'mouse' }, timeStamp: { value: time } });
        from.dispatchEvent(event);
      };
      send('pointerdown', 100, 0);
      ys.forEach((y, i) => send('pointermove', 100 + y, (i + 1) * dt));
      send('pointerup', 100 + ys.at(-1)!, (ys.length + 1) * dt);
      fixture.detectChanges();
    };
    mouse(el.querySelector('#sheet-button')!, [20, 120, 300], 10);
    expect(host.open()).toBe(true);
    const handle = el.querySelector('.drag-handle-area')!;
    mouse(handle, [20, 40, 60], 200);
    expect(host.open()).toBe(true);
    expect(el.querySelector<HTMLElement>('.sheet')!.style.getPropertyValue('--cpui-bottom-sheet-drag')).toBe('');
    mouse(handle, [20, 120, 300], 10);
    expect(host.open()).toBe(false);
  });
});
