// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, TemplateRef, viewChild } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiToast, CpuiToastOverlay, CpuiToastService, type ToastTitleContext } from './toast';
import { CpuiToastHarness } from './testing/toast-harness';
import { CpuiToastOverlayHarness } from './testing/toast-overlay-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiToastOverlay],
  template: `
    <cpui-toast-overlay><p>Page</p></cpui-toast-overlay>
    <ng-template #signed let-toast>Signed by <strong>Dr. Ada Lovelace</strong>. <a href="#" (click)="toast.dismiss()">Open</a></ng-template>
  `,
})
class Host {
  readonly overlay = viewChild.required(CpuiToastOverlay);
  readonly signed = viewChild.required<TemplateRef<ToastTitleContext>>('signed');
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('CpuiToast', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
    const service = TestBed.inject(CpuiToastService);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const visible = async () => {
      fixture.detectChanges();
      const out: string[] = [];
      for (const t of await loader.getAllHarnesses(CpuiToastHarness)) if (!(await t.isHiding())) out.push(await t.getTitle());
      return out;
    };
    return { fixture, host: fixture.componentInstance, service, loader, visible, announce };
  }

  it('shows a toast in the overlay, announces it, and runs the button', async () => {
    const { service, loader, visible, announce } = setup();
    const toast = service.add({ title: 'Order signed', buttonLabel: 'Undo' });
    expect(await visible()).toEqual(['Order signed']);
    expect(announce).toHaveBeenCalledWith('A toast appeared: Order signed, has a button: Undo', 'polite');
    let clicked = false;
    let dismissed = false;
    toast.buttonClicked.subscribe(() => (clicked = true));
    toast.dismissed.subscribe(() => (dismissed = true));
    const harness = await loader.getHarness(CpuiToastHarness);
    expect(await harness.getButtonLabel()).toBe('Undo');
    await harness.clickButton();
    expect(clicked).toBe(true);
    expect(dismissed).toBe(true);
    expect(await visible()).toEqual([]);
  });

  it('queues normal toasts and shows high priority ones first', async () => {
    const { service, visible } = setup();
    const a = service.add({ title: 'A', timeout: 0 });
    service.add({ title: 'B', timeout: 0 });
    expect(await visible()).toEqual(['A']);
    service.add({ title: 'Urgent', timeout: 0, priority: 'high' });
    expect(await visible()).toEqual(['Urgent']);
    service.add(new CpuiToast({ title: 'C', timeout: 0 }));
    // Dismissing the urgent one brings A back (postponed to the front), then B, then C.
    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      const [title] = await visible();
      order.push(title!);
      document.querySelector<HTMLElement>('.cpui-toast:not(.hiding) button:last-of-type')!.click();
    }
    void a;
    expect(order).toEqual(['Urgent', 'A', 'B']);
    expect(await visible()).toEqual(['C']);
  });

  it('hides after its timeout, not while hovered', async () => {
    const { service, visible } = setup();
    service.add({ title: 'Saved', timeout: 0.08 });
    expect(await visible()).toEqual(['Saved']);
    const el = document.querySelector('.cpui-toast') as HTMLElement;
    el.dispatchEvent(new PointerEvent('pointerenter'));
    await wait(150);
    expect(await visible()).toEqual(['Saved']);
    el.dispatchEvent(new PointerEvent('pointerleave'));
    await wait(150);
    expect(await visible()).toEqual([]);
  });

  it('dismisses the shown toast on Escape', async () => {
    const { service, visible, loader } = setup();
    service.add({ title: 'Saved', timeout: 0 });
    await visible();
    const overlay = await loader.getHarness(CpuiToastOverlayHarness);
    expect(await Promise.all((await overlay.getToasts()).map((t) => t.getTitle()))).toEqual(['Saved']);
    await overlay.pressEscape();
    expect(await visible()).toEqual([]);
  });

  it('shows a custom title template instead of the title and announces its text', async () => {
    const { fixture, host, service, loader, visible, announce } = setup();
    const toast = service.add({ title: 'Ignored', customTitle: host.signed(), buttonLabel: 'Undo', timeout: 0 });
    expect(toast.title()).toBe('');
    expect(await visible()).toEqual(['Signed by Dr. Ada Lovelace. Open']);
    const harness = await loader.getHarness(CpuiToastHarness);
    expect(await harness.hasCustomTitle()).toBe(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(announce).toHaveBeenCalledWith(
      'A toast appeared: Signed by Dr. Ada Lovelace. Open, has a button: Undo',
      'polite',
    );
    // The template gets the toast.
    document.querySelector<HTMLElement>('.cpui-toast .title a')!.click();
    expect(await visible()).toEqual([]);
  });

  it('keeps plain titles out of the custom slot', async () => {
    const { service, loader, visible } = setup();
    service.add({ title: 'Saved', timeout: 0 });
    await visible();
    expect(await (await loader.getHarness(CpuiToastHarness)).hasCustomTitle()).toBe(false);
  });
});
