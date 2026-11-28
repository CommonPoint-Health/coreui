// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccentService, DensityService, FontService, ThemeService } from 'adwaita-clinical';
import { AdwCard } from 'adwaita-clinical/card';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList } from 'adwaita-clinical/list';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { PAGES } from '../routes';
import { TEST_ENVIRONMENT } from '../shared/tokens';

@Component({
  selector: 'demo-overview-page',
  imports: [AdwActionRow, AdwBoxedList, AdwCard, AdwIcon, AdwStatusPage, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-status-page
      iconName="checklist-symbolic"
      title="Adwaita Clinical Demo"
      description="A testing surface for every widget, wired together as a real app would wire them."
    />
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="ov-env">
        <h2 class="title-4" id="ov-env">Current environment</h2>
        <adw-boxed-list>
          <adw-action-row title="Colour scheme" [subtitle]="scheme()" property />
          <adw-action-row title="Contrast" [subtitle]="theme.highContrast() ? 'High' : 'Normal'" property />
          <adw-action-row title="Accent" [subtitle]="accent.selected() ?? 'default'" property />
          <adw-action-row title="Density" [subtitle]="density.density() + ' (' + density.level() + ')'" property />
          <adw-action-row title="Font" [subtitle]="font.font() === 'opendyslexic' ? 'OpenDyslexic' : 'Adwaita Sans'" property />
          <adw-action-row title="Locale and direction" [subtitle]="env.locale + ' · ' + env.direction.toUpperCase()" property />
          <adw-action-row title="Change detection" subtitle="Zoneless" property />
          <adw-action-row title="Test Controls" subtitle="Change any of the above" activatable href="#/test-controls">
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
        </adw-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="ov-pages">
        <h2 class="title-4" id="ov-pages">Pages</h2>
        <div class="demo-cards">
          @for (page of pages; track page.path) {
            <a adw-card [routerLink]="['/', page.path]" class="demo-card">
              <adw-icon [name]="page.icon" />
              <span class="heading">{{ page.title }}</span>
              <span class="caption dimmed">{{ page.subtitle }}</span>
            </a>
          }
        </div>
      </section>

      <section class="demo-section" aria-labelledby="ov-how">
        <h2 class="title-4" id="ov-how">How to test</h2>
        <ul class="body">
          <li>Every page uses the library compiled from source: edit a component and the page reloads.</li>
          <li>Check each page in light, dark, high contrast, compact, OpenDyslexic, RTL and a second locale.</li>
          <li>Use the keyboard only: every widget follows its WAI-ARIA APG pattern. Ctrl+? lists the app shortcuts.</li>
          <li>Drag the sidebar's edge, or focus it and use the arrow keys, to resize it; Escape puts it back.</li>
          <li>Narrow the window below 600sp: the sidebar and content become one pane at a time.</li>
          <li>Windows High Contrast: emulate <code>forced-colors: active</code> in the browser's rendering tools.</li>
        </ul>
      </section>
    </div>
  `,
  styles: `
    .demo-cards {
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
    }
    .demo-card {
      display: grid;
      gap: 4px;
      justify-items: start;
      padding: 18px;
      text-decoration: none;
      --ac-icon-size: 24px;
    }
  `,
})
export class OverviewPage {
  protected readonly theme = inject(ThemeService);
  protected readonly accent = inject(AccentService);
  protected readonly density = inject(DensityService);
  protected readonly font = inject(FontService);
  protected readonly env = inject(TEST_ENVIRONMENT);
  protected readonly pages = PAGES.filter((p) => p.path !== 'overview');

  protected readonly scheme = computed(() => {
    const chosen = this.theme.colorScheme();
    const shown = this.theme.dark() ? 'dark' : 'light';
    return chosen === shown ? chosen : `${chosen} (showing ${shown})`;
  });
}
