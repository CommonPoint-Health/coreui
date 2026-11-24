// SPDX-License-Identifier: LGPL-3.0-or-later
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { EventLog } from '../shared/event-log';

@Component({
  selector: 'demo-events-page',
  imports: [AdwButton, AdwEntry, AdwSearchEntry, AdwStatusPage, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="ev-title">
        <h2 class="title-4" id="ev-title">Event log</h2>
        <p class="dimmed">
          Outputs emitted by the widgets on the demo pages, newest first (up to 200). Check that each fires once,
          with the right value, from mouse, keyboard and touch.
        </p>
        <div class="demo-row">
          <adw-search-entry (searchChanged)="query.set($event)">
            <input adw-entry type="search" aria-label="Filter events" placeholder="Filter events" />
          </adw-search-entry>
          <button adw-button variant="destructive" [disabled]="!log.count()" (click)="log.clear()">Clear Log</button>
        </div>
      </section>
      @if (shown().length) {
        <table class="demo-events">
          <caption class="visually-hidden">Logged events</caption>
          <thead>
            <tr><th scope="col">Time</th><th scope="col">Page</th><th scope="col">Event</th></tr>
          </thead>
          <tbody>
            @for (e of shown(); track e.id) {
              <tr>
                <td class="numeric">{{ e.time | date: 'HH:mm:ss.SSS' }}</td>
                <td>{{ e.source }}</td>
                <td>{{ e.message }}</td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <adw-status-page compact iconName="bug-symbolic" [title]="log.count() ? 'No Matching Events' : 'No Events Yet'"
                         description="Use a widget on any page; its outputs are recorded here." />
      }
    </div>
  `,
  styles: `
    .demo-events {
      inline-size: 100%;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
    }
    .demo-events th,
    .demo-events td {
      padding: 6px 8px;
      text-align: start;
      vertical-align: top;
      border-block-end: 1px solid var(--border-color);
    }
    .demo-events td:last-child {
      overflow-wrap: anywhere;
    }
  `,
})
export class EventsPage {
  protected readonly log = inject(EventLog);
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    const events = this.log.events();
    return q ? events.filter((e) => `${e.source} ${e.message}`.toLowerCase().includes(q)) : events;
  });
}
