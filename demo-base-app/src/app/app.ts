// SPDX-License-Identifier: LGPL-3.0-or-later
//
// The demo's window: a navigation split view (sidebar of pages, routed
// content), the primary menu (preferences, shortcuts, about) and the event
// log popover. Collapses to one pane at a time below 600sp, as a GNOME app
// would on a narrow window.
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwAlertDialogService } from 'adwaita-clinical/dialog';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarTitle, AdwWindowTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwSwitchRow } from 'adwaita-clinical/list';
import { AdwMenuButton, AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from 'adwaita-clinical/menu';
import {
  AdwNavigationPage,
  AdwNavigationSplitView,
  AdwSplitContent,
  AdwSplitSidebar,
} from 'adwaita-clinical/navigation';
import { AdwPopover, AdwPopoverTrigger } from 'adwaita-clinical/popover';
import { AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';
import { AdwPreferencesDialog } from 'adwaita-clinical/preferences-dialog';
import { AdwAppearanceSettings } from 'adwaita-clinical/settings';
import { AdwShortcutRegistry, AdwShortcutsDialogService } from 'adwaita-clinical/shortcuts';
import { AdwSidebar, AdwSidebarItem, AdwSidebarItemSuffix, AdwSidebarSection } from 'adwaita-clinical/sidebar';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { PAGES, SECTIONS } from './routes';
import { EventLog } from './shared/event-log';

@Component({
  selector: 'demo-root',
  imports: [
    DatePipe,
    RouterOutlet,
    AdwActionRow,
    AdwAppearanceSettings,
    AdwButton,
    AdwHeaderBar,
    AdwHeaderBarEnd,
    AdwHeaderBarTitle,
    AdwIcon,
    AdwMenuButton,
    AdwMenuItem,
    AdwMenuSection,
    AdwNavigationPage,
    AdwNavigationSplitView,
    AdwPopover,
    AdwPopoverTrigger,
    AdwPopoverMenu,
    AdwPreferencesDialog,
    AdwPreferencesGroup,
    AdwPreferencesPage,
    AdwSidebar,
    AdwSidebarItem,
    AdwSidebarItemSuffix,
    AdwSidebarSection,
    AdwSplitContent,
    AdwSplitSidebar,
    AdwSwitchRow,
    AdwToolbarView,
    AdwTooltip,
    AdwTopBar,
    AdwWindowTitle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Unscoped, like the library's own styles: the classes reach the host and the popover.
  encapsulation: ViewEncapsulation.None,
  host: { class: 'demo-root' },
  styleUrl: './app.scss',
  template: `
    <adw-navigation-split-view
      #split="adwNavigationSplitView"
      class="demo-window"
      collapseAt="max-width: 600sp"
      [minSidebarWidth]="220"
      [maxSidebarWidth]="300"
      [(showContent)]="showContent"
    >
      <adw-navigation-page adwSplitSidebar title="Adwaita Clinical">
        <adw-toolbar-view class="demo-fill">
          <adw-header-bar adwTopBar>
            <adw-window-title adwHeaderBarTitle title="Adwaita Clinical" subtitle="Demo" />
            <button
              adw-menu-button
              adwHeaderBarEnd
              primary
              iconName="open-menu-symbolic"
              aria-label="Main Menu"
              adwTooltip="Main Menu"
              [menu]="mainMenu"
            ></button>
          </adw-header-bar>
          <adw-sidebar
            class="demo-fill"
            label="Demo pages"
            [mode]="split.isCollapsed() ? 'page' : 'sidebar'"
            [selected]="selectedIndex()"
            (selectedChange)="open($event)"
            (activated)="open($event, true)"
          >
            @for (section of sections; track section.title) {
              <adw-sidebar-section [title]="section.title === 'Start' ? '' : section.title">
                @for (page of section.pages; track page.path) {
                  <adw-sidebar-item [title]="page.title" [subtitle]="split.isCollapsed() ? page.subtitle : ''" [iconName]="page.icon">
                    @if (page.path === 'events' && log.count()) {
                      <ng-template adwSidebarItemSuffix><span class="dimmed numeric">{{ log.count() }}</span></ng-template>
                    }
                  </adw-sidebar-item>
                }
              </adw-sidebar-section>
            }
          </adw-sidebar>
        </adw-toolbar-view>
      </adw-navigation-page>

      <adw-navigation-page adwSplitContent [title]="current().title">
        <adw-toolbar-view class="demo-fill">
          <adw-header-bar adwTopBar>
            <button
              adw-button
              adwHeaderBarEnd
              aria-label="Recent Events"
              adwTooltip="Recent Events"
              [adwPopoverTrigger]="recent"
            >
              <adw-icon name="bug-symbolic" />
            </button>
          </adw-header-bar>
          <main #main class="demo-content" [attr.aria-label]="current().title">
            <router-outlet />
          </main>
        </adw-toolbar-view>
      </adw-navigation-page>
    </adw-navigation-split-view>

    <adw-popover-menu #mainMenu aria-label="Main Menu">
      <adw-menu-section>
        <button adw-menu-item (activated)="prefsOpen.set(true)" accel="Ctrl+,">Preferences</button>
        <button adw-menu-item (activated)="showShortcuts()" accel="Ctrl+?">Keyboard Shortcuts</button>
        <button adw-menu-item (activated)="about()">About the Demo</button>
      </adw-menu-section>
    </adw-popover-menu>

    <adw-popover #recent aria-label="Recent Events" position="below">
      <div class="demo-recent">
        <h2 class="heading">Recent events</h2>
        @if (recentEvents().length) {
          <ol class="demo-recent-list">
            @for (e of recentEvents(); track e.id) {
              <li><span class="dimmed caption numeric">{{ e.time | date: 'HH:mm:ss' }}</span> <strong>{{ e.source }}</strong> {{ e.message }}</li>
            }
          </ol>
        } @else {
          <p class="dimmed">No events yet. Use a widget on any page.</p>
        }
        <div class="demo-row">
          <button adw-button flat (click)="log.clear()" [disabled]="!log.count()">Clear</button>
          <button adw-button (click)="go('events')">Open Event Log</button>
        </div>
      </div>
    </adw-popover>

    <adw-preferences-dialog [(open)]="prefsOpen" searchEnabled [contentHeight]="560">
      <adw-preferences-page name="appearance" title="Appearance" iconName="appearance-symbolic">
        <adw-appearance-settings description="Saved in this browser (localStorage) and restored on reload" />
      </adw-preferences-page>
      <adw-preferences-page name="demo" title="Demo" iconName="cogged-wheel-symbolic">
        <adw-preferences-group title="Event log" description="Outputs from the demo pages">
          <adw-switch-row title="Log widget events" subtitle="Turn off to keep the log quiet" [(active)]="log.enabled" />
          <adw-action-row title="Recorded events" [subtitle]="log.count() + ''" />
        </adw-preferences-group>
      </adw-preferences-page>
    </adw-preferences-dialog>
  `,
})
export class App {
  protected readonly log = inject(EventLog);
  private readonly router = inject(Router);
  private readonly alerts = inject(AdwAlertDialogService);
  private readonly shortcuts = inject(AdwShortcutsDialogService);

  protected readonly sections = SECTIONS.map((title) => ({ title, pages: PAGES.filter((p) => p.section === title) }));
  /** Sidebar items are flattened in section order: keep the index mapping in the same order. */
  private readonly ordered = this.sections.flatMap((s) => s.pages);

  protected readonly showContent = signal(false);
  protected readonly prefsOpen = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly current = computed(() => {
    const path = this.url().replace(/^\//, '').split(/[?#/]/)[0];
    return this.ordered.find((p) => p.path === path) ?? this.ordered[0]!;
  });
  protected readonly selectedIndex = computed(() => this.ordered.indexOf(this.current()));
  protected readonly recentEvents = computed(() => this.log.events().slice(0, 8));
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    const registry = inject(AdwShortcutRegistry);
    const off = registry.register({
      title: 'Demo',
      items: [
        { title: 'Preferences', accelerator: '<Primary>comma', action: () => this.prefsOpen.set(true) },
        { title: 'Next page', accelerator: '<Alt>Page_Down', action: () => this.step(1) },
        { title: 'Previous page', accelerator: '<Alt>Page_Up', action: () => this.step(-1) },
      ],
    });
    inject(DestroyRef).onDestroy(off);

    // A new page starts at the top: the toolbar view's scroller keeps its offset otherwise.
    effect(() => {
      this.url();
      for (let el = this.main().nativeElement.parentElement; el; el = el.parentElement) {
        if (el.scrollTop) el.scrollTop = 0;
      }
    });
  }

  protected open(index: number, activated = false): void {
    const page = this.ordered[index];
    if (!page) return;
    if (page !== this.current()) void this.router.navigate(['/', page.path]);
    if (activated) this.showContent.set(true);
  }

  protected go(path: string): void {
    void this.router.navigate(['/', path]);
    this.showContent.set(true);
  }

  private step(delta: number): void {
    const i = (this.selectedIndex() + delta + this.ordered.length) % this.ordered.length;
    this.open(i, true);
  }

  protected showShortcuts(): void {
    this.shortcuts.open();
  }

  protected about(): void {
    void this.alerts.choose({
      heading: 'Adwaita Clinical Demo',
      body:
        'A testing surface for the Adwaita Clinical component library. Every page uses the library ' +
        'compiled from source, so changes to a component show here on save. Adwaita-styled; not an ' +
        'official GNOME product. LGPL-3.0-or-later.',
      responses: [{ id: 'close', label: 'Close' }],
      defaultResponse: 'close',
    });
  }
}
