// SPDX-License-Identifier: LGPL-3.0-or-later
//
// The demo's window: a navigation split view (sidebar of pages, routed
// content) and the primary menu (preferences, shortcuts, about). The sidebar
// is user-resizable (its width is kept in localStorage). Collapses to one pane
// at a time below 600sp, as a GNOME app would on a narrow window.
import { DOCUMENT } from '@angular/common';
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
import { AdwBanner } from 'adwaita-clinical/banner';
import { AdwAboutDialog } from 'adwaita-clinical/dialog';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarTitle, AdwWindowTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwButtonRow, AdwRowSuffix, AdwSpinRow } from 'adwaita-clinical/list';
import { AdwMenuButton, AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from 'adwaita-clinical/menu';
import {
  AdwNavigationPage,
  AdwNavigationSplitView,
  AdwSplitContent,
  AdwSplitSidebar,
} from 'adwaita-clinical/navigation';
import { AdwPageBanner, AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';
import { AdwPreferencesDialog, AdwPreferencesSubpage } from 'adwaita-clinical/preferences-dialog';
import { AdwAppearanceSettings } from 'adwaita-clinical/settings';
import { AdwShortcutRegistry, AdwShortcutsDialogService } from 'adwaita-clinical/shortcuts';
import { AdwSidebar, AdwSidebarItem, AdwSidebarSection } from 'adwaita-clinical/sidebar';
import { AdwToastOverlay } from 'adwaita-clinical/toast';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { PAGES, SECTIONS } from './routes';

const WIDTH_KEY = 'demo-sidebar-width';

function readWidth(doc: Document): number | null {
  try {
    const value = Number(doc.defaultView?.localStorage.getItem(WIDTH_KEY) ?? NaN);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

@Component({
  selector: 'demo-root',
  imports: [
    AdwAboutDialog,
    AdwActionRow,
    AdwBanner,
    AdwButtonRow,
    AdwIcon,
    AdwPageBanner,
    AdwPreferencesGroup,
    AdwPreferencesSubpage,
    AdwRowSuffix,
    AdwSpinRow,
    AdwToastOverlay,
    RouterOutlet,
    AdwAppearanceSettings,
    AdwHeaderBar,
    AdwHeaderBarEnd,
    AdwHeaderBarTitle,
    AdwMenuButton,
    AdwMenuItem,
    AdwMenuSection,
    AdwNavigationPage,
    AdwNavigationSplitView,
    AdwPopoverMenu,
    AdwPreferencesDialog,
    AdwPreferencesPage,
    AdwSidebar,
    AdwSidebarItem,
    AdwSidebarSection,
    AdwSplitContent,
    AdwSplitSidebar,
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
      [maxSidebarWidth]="360"
      resizable
      [(sidebarWidth)]="sidebarWidth"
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
            aria-label="Demo pages"
            [mode]="split.isCollapsed() ? 'page' : 'sidebar'"
            [selected]="selectedIndex()"
            (selectedChange)="open($event)"
            (activated)="open($event, true)"
          >
            @for (section of sections; track section.title) {
              <adw-sidebar-section [title]="section.title === 'Start' ? '' : section.title">
                @for (page of section.pages; track page.path) {
                  <adw-sidebar-item [title]="page.title" [subtitle]="split.isCollapsed() ? page.subtitle : ''" [iconName]="page.icon" />
                }
              </adw-sidebar-section>
            }
          </adw-sidebar>
        </adw-toolbar-view>
      </adw-navigation-page>

      <adw-navigation-page adwSplitContent [title]="current().title">
        <!-- Toasts from AdwToastService show here, at the bottom of the content pane. -->
        <adw-toast-overlay class="demo-fill demo-toast-overlay">
          <adw-toolbar-view class="demo-fill">
            <adw-header-bar adwTopBar />
            <main #main class="demo-content" [attr.aria-label]="current().title">
              <router-outlet />
            </main>
          </adw-toolbar-view>
        </adw-toast-overlay>
      </adw-navigation-page>
    </adw-navigation-split-view>

    <adw-popover-menu #mainMenu aria-label="Main Menu">
      <adw-menu-section>
        <button adw-menu-item (activated)="prefsOpen.set(true)" accel="Ctrl+,">Preferences</button>
        <button adw-menu-item (activated)="showShortcuts()" accel="Ctrl+?">Keyboard Shortcuts</button>
        <button adw-menu-item (activated)="aboutOpen.set(true)">About the Demo</button>
      </adw-menu-section>
    </adw-popover-menu>

    <!-- A testing surface for the library compiled from source. Adwaita-styled; not an official GNOME product. -->
    <adw-about-dialog [(open)]="aboutOpen" applicationName="Adwaita Clinical Demo" applicationIcon="checklist-symbolic"
                      developerName="Adwaita Clinical contributors" version="Development build"
                      [developers]="['Adwaita Clinical contributors']"
                      copyright="© 2026 Adwaita Clinical contributors" licenseType="LGPL-3.0-or-later" />


    <adw-preferences-dialog #prefs="adwPreferencesDialog" [(open)]="prefsOpen" searchEnabled [contentHeight]="560">
      <adw-preferences-page name="appearance" title="Appearance" iconName="appearance-symbolic">
        <adw-appearance-settings description="Saved in this browser (localStorage) and restored on reload" />
      </adw-preferences-page>
      <adw-preferences-page name="window" title="Window" iconName="sidebar-left-symbolic">
        <adw-banner adwPageBanner title="The sidebar can also be resized by dragging its edge" [revealed]="true" />
        <adw-preferences-group title="Sidebar">
          <adw-action-row title="Sidebar width" [subtitle]="sidebarWidth() === null ? 'Default' : sidebarWidth() + ' sp'"
                          activatable (activated)="prefs.pushSubpage('sidebar')">
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
        </adw-preferences-group>
      </adw-preferences-page>
      <ng-template adwPreferencesSubpage="sidebar" title="Sidebar Width">
        <adw-toolbar-view>
          <adw-header-bar adwTopBar />
          <adw-preferences-page>
            <adw-preferences-group title="Sidebar width" description="Kept between 220 and 360 sp">
              <adw-spin-row title="Width" subtitle="sp" [min]="220" [max]="360" [step]="10"
                            [value]="sidebarWidth() ?? 240" (valueChange)="sidebarWidth.set($event)" />
              <adw-button-row title="Reset to Default" (activated)="sidebarWidth.set(null)" />
            </adw-preferences-group>
          </adw-preferences-page>
        </adw-toolbar-view>
      </ng-template>
    </adw-preferences-dialog>
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly shortcuts = inject(AdwShortcutsDialogService);

  protected readonly sections = SECTIONS.map((title) => ({ title, pages: PAGES.filter((p) => p.section === title) }));
  /** Sidebar items are flattened in section order: keep the index mapping in the same order. */
  private readonly ordered = this.sections.flatMap((s) => s.pages);

  protected readonly showContent = signal(false);
  protected readonly prefsOpen = signal(false);
  protected readonly aboutOpen = signal(false);
  /** The sidebar width the user dragged to (sp), restored on reload; null: the split view's default. */
  protected readonly sidebarWidth = signal<number | null>(readWidth(inject(DOCUMENT)));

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

    const doc = inject(DOCUMENT);
    effect(() => {
      const width = this.sidebarWidth();
      try {
        if (width === null) doc.defaultView?.localStorage.removeItem(WIDTH_KEY);
        else doc.defaultView?.localStorage.setItem(WIDTH_KEY, String(width));
      } catch {
        // Storage unavailable (private mode): the width lasts for this visit only.
      }
    });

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

  private step(delta: number): void {
    const i = (this.selectedIndex() + delta + this.ordered.length) % this.ordered.length;
    this.open(i, true);
  }

  protected showShortcuts(): void {
    this.shortcuts.open();
  }
}
