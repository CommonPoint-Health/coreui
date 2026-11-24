// SPDX-License-Identifier: LGPL-3.0-or-later
import { Injectable, computed, signal } from '@angular/core';

export interface LoggedEvent {
  id: number;
  time: Date;
  /** The page it came from, e.g. "Buttons". */
  source: string;
  /** What happened, e.g. "toggle button active → true". */
  message: string;
}

const LIMIT = 200;

/**
 * Records outputs emitted by the widgets on the demo pages, so testers can
 * check that each event fires once, with the right value, in the right order.
 * Shown in the header bar's event log popover and on the Test Controls page.
 */
@Injectable({ providedIn: 'root' })
export class EventLog {
  private nextId = 1;
  private readonly list = signal<readonly LoggedEvent[]>([]);

  /** Newest first. */
  readonly events = this.list.asReadonly();
  readonly count = computed(() => this.list().length);
  /** Off: events are not recorded (the switch in Preferences). */
  readonly enabled = signal(true);

  log(source: string, message: string, value?: unknown): void {
    if (!this.enabled()) return;
    const text = value === undefined ? message : `${message} → ${describe(value)}`;
    const entry: LoggedEvent = { id: this.nextId++, time: new Date(), source, message: text };
    this.list.update((l) => [entry, ...l].slice(0, LIMIT));
  }

  clear(): void {
    this.list.set([]);
  }
}

function describe(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'string') return JSON.stringify(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}
