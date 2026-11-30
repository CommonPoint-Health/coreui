// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CpuiDropEvent, CpuiDropTarget } from './drop-target';

/** A drag event with a fake DataTransfer (jsdom has neither). */
function drag(type: string, target: Element, types: string[], data: Record<string, string> = {}): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const transfer = { types, dropEffect: 'none', getData: (t: string) => data[t] ?? '', files: [] };
  Object.defineProperty(event, 'dataTransfer', { value: transfer });
  target.dispatchEvent(event);
  return event;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDropTarget],
  template: `<div [cpuiDropTarget]="types()" [activateDelay]="delay()" (dropped)="drops.push($event)"
                  (hoverActivate)="activations = activations + 1"><span>child</span></div>`,
})
class Host {
  readonly types = signal<string[]>(['text/plain']);
  readonly delay = signal(0);
  drops: CpuiDropEvent[] = [];
  activations = 0;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement.querySelector('div') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, child: el.querySelector('span')! };
}

describe('CpuiDropTarget', () => {
  it('accepts listed types, marks itself and emits the drop', () => {
    const { fixture, host, el } = setup();
    const enter = drag('dragenter', el, ['text/plain']);
    expect(enter.defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(el.hasAttribute('data-cpui-drop-active')).toBe(true);
    drag('drop', el, ['text/plain'], { 'text/plain': 'hello' });
    fixture.detectChanges();
    expect(el.hasAttribute('data-cpui-drop-active')).toBe(false);
    expect(host.drops.length).toBe(1);
    expect(host.drops[0]!.dataTransfer.getData('text/plain')).toBe('hello');
    expect(host.drops[0]!.effect).toBe('copy');
  });

  it('ignores other types and leaves the drop to the browser', () => {
    const { fixture, host, el } = setup();
    expect(drag('dragover', el, ['Files']).defaultPrevented).toBe(false);
    fixture.detectChanges();
    expect(el.hasAttribute('data-cpui-drop-active')).toBe(false);
    drag('drop', el, ['Files']);
    expect(host.drops.length).toBe(0);
  });

  it('stays active while the drag crosses children', () => {
    const { fixture, el, child } = setup();
    drag('dragenter', el, ['text/plain']);
    drag('dragenter', child, ['text/plain']);
    drag('dragleave', el, ['text/plain']);
    fixture.detectChanges();
    expect(el.hasAttribute('data-cpui-drop-active')).toBe(true);
    drag('dragleave', child, ['text/plain']);
    fixture.detectChanges();
    expect(el.hasAttribute('data-cpui-drop-active')).toBe(false);
  });

  it('activates after the drag rests for activateDelay', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, el } = setup();
      host.delay.set(500);
      fixture.detectChanges();
      drag('dragenter', el, ['Files']);
      vi.advanceTimersByTime(499);
      expect(host.activations).toBe(0);
      vi.advanceTimersByTime(1);
      expect(host.activations).toBe(1);
      drag('dragleave', el, ['Files']);
      drag('dragenter', el, ['Files']);
      drag('dragleave', el, ['Files']);
      vi.advanceTimersByTime(600);
      expect(host.activations).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
