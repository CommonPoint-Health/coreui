// SPDX-License-Identifier: LGPL-3.0-or-later
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiActionRow, CpuiComboRow, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiPreferencesGroup } from 'commonpoint-health-coreui/preferences';
import { CpuiAppearanceSettings } from 'commonpoint-health-coreui/settings';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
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
    CpuiActionRow,
    CpuiAppearanceSettings,
    CpuiButton,
    CpuiComboRow,
    CpuiOption,
    CpuiPreferencesGroup,
    CpuiRowSuffix,
    CpuiToggle,
    CpuiToggleGroup,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <cpui-appearance-settings
        description="Applied at once through ThemeService, AccentService, DensityService and FontService, and saved in localStorage"
      />

      <cpui-preferences-group
        title="Locale and direction"
        description="Library strings are read when the app starts, so applying reloads the page. A URL such as ?locale=ar&dir=rtl overrides the saved choice for one load."
      >
        <cpui-combo-row title="Locale" subtitle="Terra's locales" searchEnabled [(value)]="locale" (valueChange)="localeChanged($event)">
          @for (l of locales; track l) {
            <cpui-option [value]="l">{{ l }} – {{ names.of(l) }}</cpui-option>
          }
        </cpui-combo-row>
        <cpui-action-row title="Text direction" subtitle="Follows the locale unless chosen">
          <cpui-toggle-group cpuiRowSuffix aria-label="Text direction" [(active)]="direction">
            <button cpui-toggle name="ltr">LTR</button>
            <button cpui-toggle name="rtl">RTL</button>
          </cpui-toggle-group>
        </cpui-action-row>
        <cpui-action-row title="Running now" [subtitle]="env.locale + ' · ' + env.direction.toUpperCase()">
          <button cpui-button cpuiRowSuffix flat (click)="reset()">Reset</button>
          <button cpui-button cpuiRowSuffix variant="suggested" [disabled]="!changed()" (click)="apply()">Apply and Reload</button>
        </cpui-action-row>
      </cpui-preferences-group>

      <cpui-preferences-group title="Things the browser controls" description="Not set by the app: emulate them in the browser's developer tools (Rendering panel in Chromium).">
        <cpui-action-row title="Reduced motion" [subtitle]="media('(prefers-reduced-motion: reduce)') ? 'On' : 'Off'" property />
        <cpui-action-row title="Forced colours (Windows High Contrast)" [subtitle]="media('(forced-colors: active)') ? 'Active' : 'Off'" property />
        <cpui-action-row title="System colour scheme" [subtitle]="media('(prefers-color-scheme: dark)') ? 'Dark' : 'Light'" property />
        <cpui-action-row title="System contrast" [subtitle]="media('(prefers-contrast: more)') ? 'More' : 'No preference'" property />
      </cpui-preferences-group>
    </div>
  `,
})
export class TestControlsPage {
  private readonly doc = inject(DOCUMENT);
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
    const loc = this.doc.defaultView?.location;
    if (loc) applyTestEnvironment({ locale: this.locale() ?? this.env.locale, direction }, loc);
  }

  protected reset(): void {
    const loc = this.doc.defaultView?.location;
    if (loc) resetTestEnvironment(loc);
  }
}
