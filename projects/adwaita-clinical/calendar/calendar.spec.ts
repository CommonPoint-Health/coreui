// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, LOCALE_ID, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwCalendar, weekStartFor } from './calendar';
import { AdwCalendarHarness } from './testing/calendar-harness';

@Component({
  imports: [AdwCalendar],
  template: `<adw-calendar [(value)]="date" [weekStart]="1" [min]="min" [markedDays]="marked" showWeekNumbers [showHeading]="heading()" [showDayNames]="dayNames()" />`,
})
class Host {
  readonly heading = signal(true);
  readonly dayNames = signal(true);
  readonly date = signal<Date | null>(new Date(2026, 10, 15)); // Sunday 15 November 2026
  readonly min = new Date(2026, 9, 1);
  readonly marked = [new Date(2026, 10, 20)];
}

describe('AdwCalendar', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'en-GB' }] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, cal: () => loader.getHarness(AdwCalendarHarness) };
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
