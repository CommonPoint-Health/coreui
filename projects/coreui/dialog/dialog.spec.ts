// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CPUI_DIALOG_DATA, CpuiDialog, CpuiDialogClose, CpuiDialogDefault, CpuiDialogRef, CpuiDialogService } from './dialog';
import { CpuiBreakpoint, BreakpointService } from 'commonpoint-health-coreui';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiHeaderBarHarness } from 'commonpoint-health-coreui/header-bar/testing';
import { CpuiDialogHarness } from './testing/dialog-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDialogClose],
  template: `
    <p>Patient: {{ data.name }}</p>
    <input id="first" />
    <button id="ok" [cpuiDialogClose]="'ok'">OK</button>
  `,
})
class Content {
  readonly data = inject(CPUI_DIALOG_DATA) as { name: string };
  readonly ref = inject(CpuiDialogRef);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDialog, CpuiDialogClose, CpuiDialogDefault, CpuiHeaderBar],
  template: `
    <button id="opener" (click)="open.set(true)">Open</button>
    <cpui-dialog title="Edit allergy" [(open)]="open" [canClose]="canClose()" (closeAttempt)="attempts = attempts + 1" (closed)="result = $event">
      <cpui-header-bar />
      <input id="name" />
      <button id="save" cpuiDialogDefault [cpuiDialogClose]="'saved'">Save</button>
    </cpui-dialog>
  `,
})
class Host {
  readonly open = signal(false);
  readonly canClose = signal(true);
  attempts = 0;
  result: unknown;
}

const settle = () => new Promise((r) => setTimeout(r, 20));

describe('CpuiDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('opens a component as a modal dialog with data, focus inside, and a result', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const service = TestBed.inject(CpuiDialogService);
    const ref = service.open<string>(Content, { title: 'Details', data: { name: 'Ada' } });
    fixture.detectChanges();
    await fixture.whenStable();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await root.getHarness(CpuiDialogHarness.with({ title: 'Details' }));
    expect(await dialog.getRole()).toBe('dialog');
    expect(await (await dialog.host()).getAttribute('aria-modal')).toBe('true');
    expect(await dialog.getText()).toContain('Patient: Ada');
    await settle();
    // Focus is in the dialog (the first tabbable in a browser with layout).
    expect(document.activeElement?.closest('.cpui-dialog-host')).not.toBeNull();
    let result: string | undefined;
    ref.closed.subscribe((r) => (result = r));
    (document.querySelector('#ok') as HTMLElement).click();
    await settle();
    expect(result).toBe('ok');
    expect(document.querySelector('.cpui-dialog-host')).toBeNull();
  });

  it('closes on Escape and the dimming, or emits closeAttempt when it cannot close', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    host.canClose.set(false);
    host.open.set(true);
    fixture.detectChanges();
    let dialog = await root.getHarness(CpuiDialogHarness);
    await dialog.pressEscape();
    await dialog.clickDimming();
    expect(host.attempts).toBe(2);
    expect(host.open()).toBe(true);
    host.canClose.set(true);
    fixture.detectChanges();
    dialog = await root.getHarness(CpuiDialogHarness);
    await dialog.pressEscape();
    await settle();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
    expect(await root.getAllHarnesses(CpuiDialogHarness)).toEqual([]);
  });

  it('gives header bars in it its title and a close button that respects canClose (decision 0018)', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    host.canClose.set(false);
    host.open.set(true);
    fixture.detectChanges();
    const bar = await root.getHarness(CpuiHeaderBarHarness);
    expect(await bar.getTitle()).toBe('Edit allergy');
    const [close] = await bar.getEndItems();
    expect(await close!.getAttribute('aria-label')).toBe('Close');
    await close!.click();
    expect(host.attempts).toBe(1);
    expect(host.open()).toBe(true);
    host.canClose.set(true);
    fixture.detectChanges();
    await close!.click();
    await settle();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
  });

  it('clicks the default button on Enter in a text field and reports its result', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    host.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = document.querySelector('#name') as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();
    fixture.detectChanges();
    expect(host.result).toBe('saved');
    expect(host.open()).toBe(false);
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

describe('CpuiDialogRef signals: canClose and followsContentSize', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('canClose can change while the dialog is open', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiDialogService).open<string>(Content, { title: 'Details', data: { name: 'Ada' } });
    fixture.detectChanges();
    await fixture.whenStable();
    let attempts = 0;
    let closed = false;
    ref.closeAttempt.subscribe(() => attempts++);
    ref.closed.subscribe(() => (closed = true));
    expect(ref.canClose()).toBe(true);
    ref.canClose.set(false);
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(CpuiDialogHarness);
    await dialog.pressEscape();
    await settle();
    expect(attempts).toBe(1);
    expect(closed).toBe(false);
    ref.canClose.set(true);
    await dialog.pressEscape();
    await settle();
    expect(closed).toBe(true);
  });

  it('keeps the size it opened with unless it follows its content (follows-content-size)', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiDialogService).open<string>(Content, {
      title: 'Details',
      data: { name: 'Ada' },
      presentation: 'floating',
    });
    const host = document.querySelector<HTMLElement>('.cpui-dialog-host')!;
    const sheet = host.querySelector<HTMLElement>('.cpui-dialog-sheet')!;
    // jsdom has no layout: give the sheet a size to measure.
    sheet.style.width = '420px';
    sheet.style.height = '300px';
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    fixture.detectChanges();
    expect(host.style.getPropertyValue('--cpui-dialog-content-width')).toBe('420px');
    expect(host.style.getPropertyValue('--cpui-dialog-natural-height')).toBe('300px');
    expect(host.style.getPropertyValue('--cpui-dialog-content-height')).toBe('');
    ref.followsContentSize.set(true);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(host.style.getPropertyValue('--cpui-dialog-content-width')).toBe('');
    expect(host.style.getPropertyValue('--cpui-dialog-natural-height')).toBe('');
    // Back off: measured again from the current size.
    sheet.style.width = '380px';
    ref.followsContentSize.set(false);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(host.style.getPropertyValue('--cpui-dialog-content-width')).toBe('380px');
  });

  it('ignores contentWidth while following the content', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    TestBed.inject(CpuiDialogService).open(Content, {
      title: 'Details',
      data: { name: 'Ada' },
      contentWidth: 500,
      followsContentSize: true,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    const host = document.querySelector<HTMLElement>('.cpui-dialog-host')!;
    expect(host.style.getPropertyValue('--cpui-dialog-content-width')).toBe('');
  });
});

describe('CpuiDialog as a bottom sheet: swipe down to close', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  async function openSheet(options: { canClose?: boolean; presentation?: 'bottom-sheet' | 'floating' } = {}) {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiDialogService).open<string>(Content, {
      title: 'Details',
      data: { name: 'Ada' },
      presentation: options.presentation ?? 'bottom-sheet',
      canClose: options.canClose ?? true,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    const host = document.querySelector<HTMLElement>('.cpui-dialog-host')!;
    const sheet = host.querySelector<HTMLElement>('.cpui-dialog-sheet')!;
    Object.defineProperty(sheet, 'offsetHeight', { value: 400 });
    let attempts = 0;
    ref.closeAttempt.subscribe(() => attempts++);
    const closed = { value: false };
    ref.closed.subscribe(() => (closed.value = true));
    const drag = (to: number, ms: number, end = 'touchend') => {
      const p = sheet.querySelector('p')!;
      // A first move past the tracker's 16 px threshold, then `to` px further: the sheet follows by `to`.
      touch(p, 'touchstart', 100, 0);
      const move = touch(p, 'touchmove', 120, ms / 4);
      touch(p, 'touchmove', 120 + to / 2, ms / 2);
      touch(p, 'touchmove', 120 + to, ms);
      fixture.detectChanges();
      const during = host.style.getPropertyValue('--cpui-dialog-drag');
      touch(p, end, 120 + to, ms);
      fixture.detectChanges();
      return { move, during };
    };
    return { fixture, host, sheet, drag, closed, attempts: () => attempts };
  }

  it('follows a downward touch and closes past half the height', async () => {
    const { host, drag, closed } = await openSheet();
    const { move, during } = drag(240, 2000);
    expect(move.defaultPrevented).toBe(true);
    expect(parseFloat(during)).toBeCloseTo(240);
    expect(host.classList.contains('closing')).toBe(true);
    await settle();
    expect(closed.value).toBe(true);
  });

  it('closes on a fast flick, and springs back from a short slow drag', async () => {
    const slow = await openSheet();
    slow.drag(60, 2000);
    expect(slow.host.classList.contains('closing')).toBe(false);
    expect(slow.host.style.getPropertyValue('--cpui-dialog-drag')).toBe('');
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
    const fast = await openSheet();
    fast.drag(60, 60); // 1 px/ms
    expect(fast.host.classList.contains('closing')).toBe(true);
  });

  it('leaves upward moves and scrolled content to the page, and cancelled touches spring back', async () => {
    const { host, sheet, drag } = await openSheet();
    const p = sheet.querySelector('p')!;
    touch(p, 'touchstart', 100, 0);
    expect(touch(p, 'touchmove', 60, 10).defaultPrevented).toBe(false);
    touch(p, 'touchend', 60, 10);
    const scroller = p.parentElement!;
    Object.defineProperty(scroller, 'scrollTop', { value: 40, configurable: true });
    expect(drag(240, 100).move.defaultPrevented).toBe(false);
    expect(host.classList.contains('closing')).toBe(false);
    Object.defineProperty(scroller, 'scrollTop', { value: 0, configurable: true });
    drag(300, 100, 'touchcancel');
    expect(host.classList.contains('closing')).toBe(false);
    expect(host.style.getPropertyValue('--cpui-dialog-drag')).toBe('');
  });

  it('does not swipe when it cannot close (prepare_cb), nor as a floating dialog', async () => {
    const locked = await openSheet({ canClose: false });
    expect(locked.drag(300, 100).move.defaultPrevented).toBe(false);
    expect(locked.attempts()).toBe(0);
    expect(locked.host.classList.contains('closing')).toBe(false);
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
    const floating = await openSheet({ presentation: 'floating' });
    expect(floating.drag(300, 100).move.defaultPrevented).toBe(false);
    expect(floating.host.classList.contains('closing')).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBreakpoint],
  template: `
    <p *cpuiBreakpoint="'max-width: 10000px'; else wide" id="narrow">narrow</p>
    <ng-template #wide><p id="wide">wide</p></ng-template>
  `,
})
class BreakpointContent {
  readonly ref = inject(CpuiDialogRef);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDialog, CpuiBreakpoint],
  template: `
    <p *cpuiBreakpoint="'max-width: 10000px'" id="viewport-bp">viewport</p>
    <cpui-dialog title="Order" [contentWidth]="420" [(open)]="open" #dialog="cpuiDialog">
      <p *cpuiBreakpoint="'min-width: 1px'; else none" id="dialog-bp">in dialog</p>
      <ng-template #none><p id="dialog-none">no breakpoint</p></ng-template>
    </cpui-dialog>
  `,
})
class BreakpointHost {
  readonly open = signal(false);
  readonly dialog = viewChild.required(CpuiDialog);
}

describe('CpuiDialog breakpoints (adw_dialog_add_breakpoint)', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  // jsdom has no layout or ResizeObserver: the size is set as the container's observer would.
  // The Chromium story test "Breakpoints" measures a real sheet.
  const measure = (host: { resize(size: { width: number; height: number; rootFontSize: number } | null): boolean }, width: number) =>
    host.resize({ width, height: 400, rootFontSize: 16 });

  it('gives content opened by the service the breakpoints of the dialog, marked on the sheet', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiDialogService).open(BreakpointContent, { title: 'Breakpoints', contentWidth: 420 });
    fixture.detectChanges();
    await fixture.whenStable();
    // Nothing applies before the sheet is measured.
    expect(ref.currentBreakpoint()).toBeNull();
    expect(document.querySelector('.cpui-dialog-sheet #wide')).not.toBeNull();
    measure(ref.__breakpoints, 420);
    fixture.detectChanges();
    await fixture.whenStable();
    const sheet = document.querySelector<HTMLElement>('.cpui-dialog-sheet')!;
    expect(ref.currentBreakpoint()?.condition()).toBe('max-width: 10000px');
    expect(sheet.getAttribute('data-cpui-breakpoint')).toBe('max-width: 10000px');
    expect(sheet.querySelector('#narrow')).not.toBeNull();
    ref.close();
    await settle();
    // Closing forgets the size.
    expect(ref.currentBreakpoint()).toBeNull();
  });

  it('applies only the last matching breakpoint, and follows a new size', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiDialogService).open(BreakpointContent, { title: 'Breakpoints' });
    fixture.detectChanges();
    ref.__breakpoints.resize({ width: 20000, height: 400, rootFontSize: 16 });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(ref.currentBreakpoint()).toBeNull();
    expect(document.querySelector('.cpui-dialog-sheet #wide')).not.toBeNull();
    ref.__breakpoints.resize({ width: 400, height: 400, rootFontSize: 16 });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.cpui-dialog-sheet #narrow')).not.toBeNull();
    expect(document.querySelector('.cpui-dialog-sheet #wide')).toBeNull();
  });

  it('gives cpui-dialog content its own breakpoints, apart from the viewport, none while closed', async () => {
    const fixture = TestBed.createComponent(BreakpointHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const dialog = fixture.componentInstance.dialog();
    // The directive in the declaration registered with the dialog, not the viewport.
    expect(TestBed.inject(BreakpointService).currentBreakpoint()?.condition()).not.toBe('min-width: 1px');
    expect(dialog.currentBreakpoint()).toBeNull();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    measure(dialog.breakpoints, 420);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dialog.currentBreakpoint()?.condition()).toBe('min-width: 1px');
    expect(document.querySelector('.cpui-dialog-sheet')?.getAttribute('data-cpui-breakpoint')).toBe('min-width: 1px');
    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    await settle();
    expect(dialog.currentBreakpoint()).toBeNull();
  });
});
