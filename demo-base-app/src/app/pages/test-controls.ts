// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwActionRow, AdwComboRow, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwOption } from 'adwaita-clinical/dropdown';
import { AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { AdwAppearanceSettings } from 'adwaita-clinical/settings';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { EventLog } from '../shared/event-log';
import {
  LOCALES,
  applyTestEnvironment,
  directionOf,
  resetTestEnvironment,
  type DemoDirection,
  type DemoLocale,
} from '../shared/test-environment';
import { TEST_ENVIRONMENT } from '../shared/tokens';

@Component({
  selector: 'demo-test-controls-page',
  imports: [
    AdwActionRow,
    AdwAppearanceSettings,
    AdwButton,
    AdwComboRow,
    AdwOption,
    AdwPreferencesGroup,
    AdwRowSuffix,
    AdwToggle,
    AdwToggleGroup,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <adw-appearance-settings
        description="Applied at once through ThemeService, AccentService, DensityService and FontService, and saved in localStorage"
      />

      <adw-preferences-group
        title="Locale and direction"
        description="Library strings are read when the app starts, so applying reloads the page. A URL such as ?locale=ar&dir=rtl overrides the saved choice for one load."
      >
        <adw-combo-row title="Locale" subtitle="Terra's locales" enableSearch [(value)]="locale" (valueChange)="localeChanged($event)">
          @for (l of locales; track l) {
            <adw-option [value]="l">{{ l }} – {{ names.of(l) }}</adw-option>
          }
        </adw-combo-row>
        <adw-action-row title="Text direction" subtitle="Follows the locale unless chosen">
          <adw-toggle-group adwRowSuffix aria-label="Text direction" [(active)]="direction">
            <button adw-toggle name="ltr">LTR</button>
            <button adw-toggle name="rtl">RTL</button>
          </adw-toggle-group>
        </adw-action-row>
        <adw-action-row title="Running now" [subtitle]="env.locale + ' · ' + env.direction.toUpperCase()">
          <button adw-button adwRowSuffix flat (click)="reset()">Reset</button>
          <button adw-button adwRowSuffix variant="suggested" [disabled]="!changed()" (click)="apply()">Apply and Reload</button>
        </adw-action-row>
      </adw-preferences-group>

      <adw-preferences-group title="Things the browser controls" description="Not set by the app: emulate them in the browser's developer tools (Rendering panel in Chromium).">
        <adw-action-row title="Reduced motion" [subtitle]="media('(prefers-reduced-motion: reduce)') ? 'On' : 'Off'" property />
        <adw-action-row title="Forced colours (Windows High Contrast)" [subtitle]="media('(forced-colors: active)') ? 'Active' : 'Off'" property />
        <adw-action-row title="System colour scheme" [subtitle]="media('(prefers-color-scheme: dark)') ? 'Dark' : 'Light'" property />
        <adw-action-row title="System contrast" [subtitle]="media('(prefers-contrast: more)') ? 'More' : 'No preference'" property />
      </adw-preferences-group>

      <adw-preferences-group title="Event log">
        <adw-action-row title="Recorded events" [subtitle]="log.count() + ''">
          <button adw-button adwRowSuffix variant="destructive" [disabled]="!log.count()" (click)="log.clear()">Clear</button>
        </adw-action-row>
      </adw-preferences-group>
    </div>
  `,
})
export class TestControlsPage {
  private readonly doc = inject(DOCUMENT);
  protected readonly log = inject(EventLog);
  protected readonly env = inject(TEST_ENVIRONMENT);
  protected readonly locales = LOCALES;
  protected readonly names = new Intl.DisplayNames([this.env.locale], { type: 'language' });

  protected readonly locale = signal<DemoLocale | null>(this.env.locale);
  protected readonly direction = signal<string | null>(this.env.direction);
  protected readonly changed = computed(
    () => this.locale() !== this.env.locale || this.direction() !== this.env.direction,
  );

  protected localeChanged(locale: DemoLocale | null): void {
    if (locale) this.direction.set(directionOf(locale));
  }

  protected media(query: string): boolean {
    return this.doc.defaultView?.matchMedia(query).matches ?? false;
  }

  protected apply(): void {
    const direction = (this.direction() ?? 'ltr') as DemoDirection;
    this.log.log('Test Controls', 'apply locale and direction', `${this.locale()} ${direction}`);
    const loc = this.doc.defaultView?.location;
    if (loc) applyTestEnvironment({ locale: this.locale() ?? this.env.locale, direction }, loc);
  }

  protected reset(): void {
    const loc = this.doc.defaultView?.location;
    if (loc) resetTestEnvironment(loc);
  }
}
