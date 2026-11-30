// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CpuiCalendar, weekStartFor } from './calendar';
import { __DateRangeSet, rangeContains, type CpuiDateRange } from './date-range';
import { CpuiCalendarHarness } from './testing/calendar-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCalendar],
  template: `<cpui-calendar [(value)]="date" [weekStart]="1" [min]="min" [markedDays]="marked" showWeekNumbers [showHeading]="heading()" [showDayNames]="dayNames()" />`,
})
class Host {
  readonly heading = signal(true);
  readonly dayNames = signal(true);
  readonly date = signal<Date | null>(new Date(2026, 10, 15)); // Sunday 15 November 2026
  readonly min = new Date(2026, 9, 1);
  readonly marked = [new Date(2026, 10, 20)];
}

describe('CpuiCalendar', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'en-GB' }] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, cal: () => loader.getHarness(CpuiCalendarHarness) };
  }

  it('shows the month as a grid with Intl weekday names from the week start', async () => {
    const { fixture, cal } = setup();
    const c = await cal();
    expect(await c.getHeading()).toBe('November 2026');
    expect(await c.getDayNames()).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
    expect(await c.getSelected()).toBe('Sunday, 15 November 2026');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('table')!.getAttribute('role')).toBe('grid');
    expect(el.querySelectorAll('tbody tr').length).toBe(6);
    expect(el.querySelector('td.marked')!.getAttribute('aria-label')).toContain('20 November');
    // ISO week numbers: the row of 16 November 2026 is week 47.
    expect([...el.querySelectorAll('tbody th')].map((t) => t.textContent!.trim())).toContain('47');
  });

  it('hides the heading and day names from sight (show-heading, show-day-names)', async () => {
    const { fixture, host, cal } = setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.header')).not.toBeNull();
    host.heading.set(false);
    host.dayNames.set(false);
    fixture.detectChanges();
    expect(el.querySelector('.header')).toBeNull();
    expect(el.querySelector('thead')!.classList).toContain('visually-hidden');
    // The grid keeps its name and column headers.
    const c = await cal();
    expect(await c.getHeading()).toBe('November 2026');
    expect((await c.getDayNames()).length).toBe(7);
    expect(el.querySelector('table')!.getAttribute('aria-labelledby')).toBe(el.querySelector('h2')!.id);
  });

  it('moves with keys and chooses with Enter', async () => {
    const { host, cal } = setup();
    const c = await cal();
    await c.pressKey(TestKey.RIGHT_ARROW);
    expect(await c.getFocusDay()).toBe('Monday, 16 November 2026');
    await c.pressKey(TestKey.DOWN_ARROW);
    expect(await c.getFocusDay()).toBe('Monday, 23 November 2026');
    await c.pressKey(TestKey.HOME);
    await c.pressKey(TestKey.END);
    expect(await c.getFocusDay()).toBe('Sunday, 29 November 2026');
    await c.pressKey(TestKey.PAGE_DOWN);
    expect(await c.getHeading()).toBe('December 2026');
    await c.pressKey(TestKey.PAGE_UP, { shift: true });
    // A year back is before min (1 October 2026): the tab stop stops there.
    expect(await c.getHeading()).toBe('October 2026');
    expect(await c.getFocusDay()).toBe('Thursday, 1 October 2026');
    await c.pressKey(TestKey.ENTER);
    expect(host.date()).toEqual(new Date(2026, 9, 1));
  });

  it('keeps within min and steps months with the header', async () => {
    const { host, cal } = setup();
    const c = await cal();
    await c.step('previous-month');
    expect(await c.getHeading()).toBe('October 2026');
    await c.selectDay(5);
    expect(host.date()!.getDate()).toBe(5);
    await c.pressKey(TestKey.PAGE_UP);
    // September is before min: the tab stop stays on 1 October.
    expect(await c.getFocusDay()).toBe('Thursday, 1 October 2026');
  });

  it('knows week starts from Intl', () => {
    expect(weekStartFor('en-US')).toBe(0);
    expect(weekStartFor('de')).toBe(1);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCalendar],
  template: `<cpui-calendar selectionMode="range" months="2" [weekStart]="1" [(range)]="range" [unavailable]="closed" (rangeStart)="started = $event" />`,
})
class RangeHost {
  started: Date | null = null;
  readonly range = signal<CpuiDateRange | null>({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) });
  readonly closed: CpuiDateRange[] = [
    { start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), reason: 'holiday' },
    { start: new Date(2026, 11, 12), end: new Date(2026, 11, 13) },
  ];
}

describe('CpuiCalendar range and unavailable days', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'en-GB' }] });
    const fixture = TestBed.createComponent(RangeHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, cal: () => loader.getHarness(CpuiCalendarHarness) };
  }

  it('shows two months and selects the range ends and the days between', async () => {
    const { fixture, cal } = setup();
    const c = await cal();
    expect(await c.getHeadings()).toEqual(['December 2026', 'January 2027']);
    expect(await c.getSelectedDays()).toEqual([
      'Tuesday, 8 December 2026',
      'Wednesday, 9 December 2026',
      'Thursday, 10 December 2026',
    ]);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('table')!.getAttribute('aria-multiselectable')).toBe('true');
    expect(el.querySelector('td.range-start')!.getAttribute('aria-label')).toContain('8 December');
    expect(el.querySelector('td.in-range')!.getAttribute('aria-label')).toContain('9 December');
    // Neighbouring months' days are left empty when several months are shown.
    expect(el.querySelectorAll('td.other-month').length).toBe(0);
  });

  it('chooses a start, then an end; a day before the start starts again', async () => {
    const { host, cal } = setup();
    const c = await cal();
    await c.selectDay(15);
    expect(host.started).toEqual(new Date(2026, 11, 15));
    expect(await c.getSelectedDays()).toEqual(['Tuesday, 15 December 2026']);
    await c.selectDay(14);
    expect(host.started).toEqual(new Date(2026, 11, 14));
    await c.selectDay(5, 1);
    expect(host.range()).toEqual({ start: new Date(2026, 11, 14), end: new Date(2027, 0, 5) });
  });

  it('draws unavailable days disabled, reachable by keys but not choosable', async () => {
    const { host, cal } = setup();
    const c = await cal();
    expect(await c.getUnavailableDays()).toEqual([
      'Saturday, 12 December 2026',
      'Sunday, 13 December 2026',
      'Thursday, 24 December 2026',
      'Friday, 25 December 2026',
    ]);
    await c.pressKey(TestKey.RIGHT_ARROW); // 9
    await c.pressKey(TestKey.RIGHT_ARROW); // 10
    await c.pressKey(TestKey.RIGHT_ARROW); // 11
    await c.pressKey(TestKey.RIGHT_ARROW); // 12, unavailable: still reached
    expect(await c.getFocusDay()).toBe('Saturday, 12 December 2026');
    await c.pressKey(TestKey.ENTER);
    expect(await c.getSelectedDays()).toHaveLength(3);
    await c.selectDay(25);
    expect(host.started).toBeNull();
  });

  it('moves the shown months when the tab stop leaves them', async () => {
    const { cal } = setup();
    const c = await cal();
    await c.pressKey(TestKey.PAGE_DOWN);
    expect(await c.getHeadings()).toEqual(['December 2026', 'January 2027']);
    await c.pressKey(TestKey.PAGE_DOWN);
    expect(await c.getHeadings()).toEqual(['January 2027', 'February 2027']);
    await c.pressKey(TestKey.PAGE_UP);
    await c.pressKey(TestKey.PAGE_UP);
    expect(await c.getHeadings()).toEqual(['December 2026', 'January 2027']);
  });
});

describe('__DateRangeSet', () => {
  it('sorts and merges ranges and finds the given range for its reason', () => {
    const set = new __DateRangeSet([
      { start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), reason: 'holiday' },
      { start: new Date(2026, 11, 26), end: new Date(2026, 11, 26), reason: 'stocktake' },
      { start: new Date(2026, 11, 3), end: new Date(2026, 11, 1) },
    ]);
    expect(set.has(new Date(2026, 11, 2))).toBe(true);
    expect(set.has(new Date(2026, 11, 4))).toBe(false);
    expect(set.find(new Date(2026, 11, 25, 15))?.reason).toBe('holiday');
    expect(set.find(new Date(2026, 11, 26))?.reason).toBe('stocktake');
    expect(set.find(new Date(2026, 11, 27))).toBeNull();
  });
});

describe('rangeContains', () => {
  const range: CpuiDateRange = { start: new Date(2026, 11, 24), end: new Date(2026, 11, 26) };

  it('includes both end days, whatever the time of day', () => {
    expect(rangeContains(range, new Date(2026, 11, 24, 0, 0))).toBe(true);
    expect(rangeContains(range, new Date(2026, 11, 26, 23, 59))).toBe(true);
    expect(rangeContains(range, new Date(2026, 11, 23, 23, 59))).toBe(false);
    expect(rangeContains(range, new Date(2026, 11, 27))).toBe(false);
  });

  it('accepts the ends in either order', () => {
    const reversed: CpuiDateRange = { start: range.end, end: range.start };
    expect(rangeContains(reversed, new Date(2026, 11, 25))).toBe(true);
    expect(rangeContains(reversed, new Date(2026, 11, 27))).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCalendar, ReactiveFormsModule],
  template: `<cpui-calendar [formControl]="date" />`,
})
class InvalidHost {
  readonly date = new FormControl<Date | null>(null, Validators.required);
}

describe('CpuiCalendar validity', () => {
  it('sets aria-invalid once the invalid control is touched', async () => {
    const fixture = TestBed.createComponent(InvalidHost);
    fixture.detectChanges();
    const cal = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiCalendarHarness);
    expect(await cal.isInvalid()).toBe(false);
    fixture.componentInstance.date.markAsTouched();
    expect(await cal.isInvalid()).toBe(true);
    fixture.componentInstance.date.setValue(new Date(2026, 10, 15));
    expect(await cal.isInvalid()).toBe(false);
  });

  it('follows control.disable(): disabled, and a click selects nothing', async () => {
    const fixture = TestBed.createComponent(InvalidHost);
    fixture.detectChanges();
    const cal = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiCalendarHarness);
    fixture.componentInstance.date.disable();
    expect(await cal.isDisabled()).toBe(true);
    await cal.selectDay(10);
    expect(fixture.componentInstance.date.value).toBeNull();
  });
});
