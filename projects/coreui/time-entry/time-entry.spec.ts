// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiTimeEntry, type CpuiTimeOverride } from './time-entry';
import { __TimeRangeSet, type CpuiTimeRange } from './time-range';
import { CpuiTimeEntryHarness } from './testing/time-entry-harness';

const LUNCH: CpuiTimeRange = { start: 720, end: 780 };
const CLOSED: CpuiTimeRange = { start: 1080, end: 420, reason: 'the clinic is closed' };

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTimeEntry],
  template: `<cpui-time-entry aria-label="Start time" [step]="15" [listStep]="60" [unavailable]="ranges" [(value)]="time" />`,
})
class Host {
  readonly ranges = [LUNCH, CLOSED];
  readonly time = signal<number | null>(570);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTimeEntry, ReactiveFormsModule],
  template: `<cpui-time-entry aria-label="Start time" [unavailable]="ranges" [formControl]="control" />`,
})
class FormHost {
  readonly ranges = [LUNCH];
  readonly control = new FormControl<number | null>(null);
}

function setup<T>(type: new () => T, locale = 'en-US') {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  const loader = TestbedHarnessEnvironment.loader(fixture);
  return {
    fixture,
    host: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
    entry: () => loader.getHarness(CpuiTimeEntryHarness),
  };
}

describe('CpuiTimeEntry', () => {
  it('shows hour, minute and period segments as spin buttons in a named group', async () => {
    const { el, entry } = setup(Host);
    const e = await entry();
    expect(await e.getSegmentTexts()).toEqual(['09', '30', 'AM']);
    const group = el.querySelector('.time-field')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Start time');
    const hour = el.querySelector('[data-cpui-segment="hour"]')!;
    expect(hour.getAttribute('role')).toBe('spinbutton');
    expect(hour.getAttribute('aria-label')).toBe('Hours');
    expect(hour.getAttribute('aria-valuemin')).toBe('1');
    expect(hour.getAttribute('aria-valuemax')).toBe('12');
    expect(hour.getAttribute('aria-valuenow')).toBe('9');
    expect(el.querySelector('[data-cpui-segment="period"]')!.getAttribute('aria-valuetext')).toBe('AM');
  });

  it('steps segments with arrows, minutes by step and carrying into the hour', async () => {
    const { host, entry } = setup(Host);
    const e = await entry();
    await e.pressKeys('hour', TestKey.UP_ARROW);
    expect(host.time()).toBe(630);
    await e.pressKeys('minute', TestKey.UP_ARROW, TestKey.UP_ARROW);
    expect(host.time()).toBe(660); // 10:45 → 11:00
    await e.pressKeys('period', TestKey.DOWN_ARROW);
    expect(host.time()).toBe(1380); // 11:00 PM
    await e.pressKeys('hour', TestKey.HOME);
    expect(await e.getSegmentTexts()).toEqual(['01', '00', 'PM']);
    await e.pressKeys('hour', TestKey.END);
    expect(host.time()).toBe(720); // 12 PM
    await e.pressKeys('minute', TestKey.RIGHT_ARROW);
    expect(await e.getFocusedSegment()).toBe('period');
  });

  it('types digits, moves on, and sets the period with a letter', async () => {
    const { host, entry } = setup(Host);
    host.time.set(null);
    const e = await entry();
    expect(await e.getSegmentTexts()).toEqual(['--', '--', '--']);
    await e.typeInto('hour', '9');
    expect(await e.getFocusedSegment()).toBe('minute');
    expect(host.time()).toBe(540); // the minutes fill in with 00
    await e.typeInto('minute', '45');
    expect(host.time()).toBe(585);
    expect(await e.getFocusedSegment()).toBe('period');
    await e.typeInto('period', 'p');
    expect(host.time()).toBe(1305);
    await e.typeInto('hour', '12');
    expect(host.time()).toBe(765); // 12:45 PM
  });

  it('clears a segment with Backspace, leaving the value empty', async () => {
    const { host, entry } = setup(Host);
    const e = await entry();
    await e.pressKeys('minute', TestKey.BACKSPACE);
    expect(host.time()).toBeNull();
    expect(await e.getSegmentTexts()).toEqual(['09', '--', 'AM']);
    await e.typeInto('minute', '15');
    expect(host.time()).toBe(555);
  });

  it('uses a 24-hour clock where the locale does', async () => {
    const { entry } = setup(Host, 'en-GB');
    const e = await entry();
    expect(await e.hasSegment('period')).toBe(false);
    expect(await e.getSegmentTexts()).toEqual(['09', '30']);
    await e.typeInto('hour', '14');
    expect(await e.getText()).toBe('14:30');
  });

  it('is invalid at an unavailable time, with the range in the message', async () => {
    const { fixture, host, entry } = setup(Host);
    const e = await entry();
    host.time.set(735);
    fixture.detectChanges();
    expect(await e.isInvalid()).toBe(true);
    const component = fixture.debugElement.children[0]!.componentInstance as CpuiTimeEntry;
    expect(component.errors()?.cpuiTimeUnavailable?.message).toMatch(/^12:00\s*–\s*1:00\sPM is unavailable$/);
    host.time.set(1200);
    fixture.detectChanges();
    expect(component.errors()?.cpuiTimeUnavailable?.message).toMatch(/6:00\sPM – 7:00\sAM is unavailable; the clinic is closed$/);
    host.time.set(780);
    fixture.detectChanges();
    expect(await e.isInvalid()).toBe(false);
  });

  it('reports errors to Angular forms', async () => {
    const { fixture, host, entry } = setup(FormHost);
    host.control.setValue(750);
    fixture.detectChanges();
    expect(host.control.errors?.['cpuiTimeUnavailable']).toBeTruthy();
    const e = await entry();
    await e.pressKeys('hour', TestKey.UP_ARROW);
    expect(host.control.value).toBe(810);
    expect(host.control.valid).toBe(true);
    host.control.disable();
    fixture.detectChanges();
    expect(await e.isDisabled()).toBe(true);
  });

  it('lists times, keeps unavailable ones disabled, and picks one', async () => {
    const { host, entry } = setup(Host);
    const e = await entry();
    await e.openList();
    expect(await e.isListOpen()).toBe(true);
    const options = await e.getListOptions();
    expect(options.length).toBe(24);
    expect(options.find((o) => o.text.startsWith('12:00'))?.unavailable).toBe(true);
    expect(options.find((o) => o.text.startsWith('8:00'))?.unavailable).toBe(false);
    await e.pickFromList(options.find((o) => o.text.startsWith('12:00'))!.text);
    expect(host.time()).toBe(570);
    await e.pickFromList(options.find((o) => o.text.startsWith('3:00 PM') || o.text.startsWith('3:00 PM'))!.text);
    expect(host.time()).toBe(900);
    expect(await e.isListOpen()).toBe(false);
  });
});

describe('__TimeRangeSet', () => {
  it('splits wrapped ranges, merges, and finds the given range', () => {
    const set = new __TimeRangeSet([CLOSED, LUNCH, { start: 770, end: 800 }]);
    expect(set.has(719)).toBe(false);
    expect(set.has(720)).toBe(true);
    expect(set.has(799)).toBe(true);
    expect(set.has(800)).toBe(false);
    expect(set.has(1439)).toBe(true);
    expect(set.has(0)).toBe(true);
    expect(set.has(420)).toBe(false);
    expect(set.find(30)).toBe(CLOSED);
    expect(set.find(790)?.start).toBe(770);
  });
});

describe('CpuiTimeEntry overrides (decision 0070)', () => {
  @Component({
    imports: [CpuiTimeEntry, ReactiveFormsModule],
    template: `<cpui-time-entry #e="cpuiTimeEntry" aria-label="Start time" allowOverride [listStep]="60" [unavailable]="ranges"
                               [formControl]="control" (overrideChanged)="last = $event" />`,
  })
  class OverrideHost {
    readonly e = viewChild.required<CpuiTimeEntry>('e');
    readonly ranges = [LUNCH, CLOSED];
    readonly control = new FormControl<number | null>(570);
    last: CpuiTimeOverride | null = null;
  }

  it('lets the list pick an unavailable time, an error until the override is confirmed', async () => {
    const { host, entry } = setup(OverrideHost);
    const e = await entry();
    await e.openList();
    const options = await e.getListOptions();
    const noon = options.find((o) => /^12:00\sPM$/.test(o.text))!;
    expect(noon.unavailable).toBe(true);
    await e.pickFromList(noon.text);
    expect(host.control.value).toBe(720);
    expect(host.control.errors?.['cpuiTimeUnavailable']).toBeTruthy();
    expect(await e.isInvalid()).toBe(true);
    expect(host.e().overrideNeeded()).toMatch(/^12:00\s*–\s*1:00\sPM is unavailable$/);

    host.e().confirmOverride();
    expect(host.control.valid).toBe(true);
    expect(await e.isInvalid()).toBe(false);
    expect(await e.isOverridden()).toBe(true);
    expect(await e.getOverrideDescription()).toMatch(/^Overriding: 12:00\s*–\s*1:00\sPM is unavailable$/);
    expect(host.last?.range).toBe(LUNCH);

    host.e().cancelOverride();
    expect(host.control.errors?.['cpuiTimeUnavailable']).toBeTruthy();
    expect(await e.isOverridden()).toBe(false);
  });
});
