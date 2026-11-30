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
import { CpuiBanner } from 'commonpoint-health-coreui/banner';
import { CpuiAboutDialog } from 'commonpoint-health-coreui/dialog';
import { CpuiHeaderBar, CpuiHeaderBarEnd, CpuiHeaderBarTitle, CpuiWindowTitle } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiButtonRow, CpuiRowSuffix, CpuiSpinRow } from 'commonpoint-health-coreui/list';
import { CpuiMenuButton, CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import {
  CpuiNavigationPage,
  CpuiNavigationSplitView,
  CpuiSplitContent,
  CpuiSplitSidebar,
} from 'commonpoint-health-coreui/navigation';
import { CpuiPageBanner, CpuiPreferencesGroup, CpuiPreferencesPage } from 'commonpoint-health-coreui/preferences';
import { CpuiPreferencesDialog, CpuiPreferencesSubpage } from 'commonpoint-health-coreui/preferences-dialog';
import { CpuiAppearanceSettings } from 'commonpoint-health-coreui/settings';
import { CpuiShortcutRegistry, CpuiShortcutsDialogService } from 'commonpoint-health-coreui/shortcuts';
import { CpuiSidebar, CpuiSidebarItem, CpuiSidebarSection } from 'commonpoint-health-coreui/sidebar';
import { CpuiToastOverlay } from 'commonpoint-health-coreui/toast';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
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
    CpuiAboutDialog,
    CpuiActionRow,
    CpuiBanner,
    CpuiButtonRow,
    CpuiIcon,
    CpuiPageBanner,
    CpuiPreferencesGroup,
    CpuiPreferencesSubpage,
    CpuiRowSuffix,
    CpuiSpinRow,
    CpuiToastOverlay,
    RouterOutlet,
    CpuiAppearanceSettings,
    CpuiHeaderBar,
    CpuiHeaderBarEnd,
    CpuiHeaderBarTitle,
    CpuiMenuButton,
    CpuiMenuItem,
    CpuiMenuSection,
    CpuiNavigationPage,
    CpuiNavigationSplitView,
    CpuiPopoverMenu,
    CpuiPreferencesDialog,
    CpuiPreferencesPage,
    CpuiSidebar,
    CpuiSidebarItem,
    CpuiSidebarSection,
    CpuiSplitContent,
    CpuiSplitSidebar,
    CpuiToolbarView,
    CpuiTooltip,
    CpuiTopBar,
    CpuiWindowTitle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Unscoped, like the library's own styles: the classes reach the host and the popover.
  encapsulation: ViewEncapsulation.None,
  host: { class: 'demo-root' },
  styleUrl: './app.scss',
  template: `
    <cpui-navigation-split-view
      #split="cpuiNavigationSplitView"
      class="demo-window"
      collapseAt="max-width: 600sp"
      [minSidebarWidth]="220"
      [maxSidebarWidth]="360"
      resizable
      [(sidebarWidth)]="sidebarWidth"
      [(showContent)]="showContent"
    >
      <cpui-navigation-page cpuiSplitSidebar title="CommonPoint Health CoreUI">
        <cpui-toolbar-view class="demo-fill">
          <cpui-header-bar cpuiTopBar>
            <cpui-window-title cpuiHeaderBarTitle title="CommonPoint Health CoreUI" subtitle="Demo" />
            <button
              cpui-menu-button
              cpuiHeaderBarEnd
              primary
              iconName="open-menu-symbolic"
              aria-label="Main Menu"
              cpuiTooltip="Main Menu"
              [menu]="mainMenu"
            ></button>
          </cpui-header-bar>
          <cpui-sidebar
            class="demo-fill"
            aria-label="Demo pages"
            [mode]="split.isCollapsed() ? 'page' : 'sidebar'"
            [selected]="selectedIndex()"
            (selectedChange)="open($event)"
            (activated)="open($event, true)"
          >
            @for (section of sections; track section.title) {
              <cpui-sidebar-section [title]="section.title === 'Start' ? '' : section.title">
                @for (page of section.pages; track page.path) {
                  <cpui-sidebar-item [title]="page.title" [subtitle]="split.isCollapsed() ? page.subtitle : ''" [iconName]="page.icon" />
                }
              </cpui-sidebar-section>
            }
          </cpui-sidebar>
        </cpui-toolbar-view>
      </cpui-navigation-page>

      <cpui-navigation-page cpuiSplitContent [title]="current().title">
        <!-- Toasts from CpuiToastService show here, at the bottom of the content pane. -->
        <cpui-toast-overlay class="demo-fill demo-toast-overlay">
          <cpui-toolbar-view class="demo-fill">
            <cpui-header-bar cpuiTopBar />
            <main #main class="demo-content" [attr.aria-label]="current().title">
              <router-outlet />
            </main>
          </cpui-toolbar-view>
        </cpui-toast-overlay>
      </cpui-navigation-page>
    </cpui-navigation-split-view>

    <cpui-popover-menu #mainMenu aria-label="Main Menu">
      <cpui-menu-section>
        <button cpui-menu-item (activated)="prefsOpen.set(true)" accel="Ctrl+,">Preferences</button>
        <button cpui-menu-item (activated)="showShortcuts()" accel="Ctrl+?">Keyboard Shortcuts</button>
        <button cpui-menu-item (activated)="aboutOpen.set(true)">About the Demo</button>
      </cpui-menu-section>
    </cpui-popover-menu>

    <!-- A testing surface for the library compiled from source. Adwaita-styled; not an official GNOME product. -->
    <cpui-about-dialog [(open)]="aboutOpen" applicationName="CommonPoint Health CoreUI Demo" applicationIcon="checklist-symbolic"
                      developerName="CommonPoint Health CoreUI contributors" version="Development build"
                      [developers]="['CommonPoint Health CoreUI contributors']"
                      copyright="© 2026 CommonPoint Health CoreUI contributors" licenseType="LGPL-3.0-or-later" />


    <cpui-preferences-dialog #prefs="cpuiPreferencesDialog" [(open)]="prefsOpen" searchEnabled [contentHeight]="560">
      <cpui-preferences-page name="appearance" title="Appearance" iconName="appearance-symbolic">
        <cpui-appearance-settings description="Saved in this browser (localStorage) and restored on reload" />
      </cpui-preferences-page>
      <cpui-preferences-page name="window" title="Window" iconName="sidebar-left-symbolic">
        <cpui-banner cpuiPageBanner title="The sidebar can also be resized by dragging its edge" [revealed]="true" />
        <cpui-preferences-group title="Sidebar">
          <cpui-action-row title="Sidebar width" [subtitle]="sidebarWidth() === null ? 'Default' : sidebarWidth() + ' sp'"
                          activatable (activated)="prefs.pushSubpage('sidebar')">
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
        </cpui-preferences-group>
      </cpui-preferences-page>
      <ng-template cpuiPreferencesSubpage="sidebar" title="Sidebar Width">
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar />
          <cpui-preferences-page>
            <cpui-preferences-group title="Sidebar width" description="Kept between 220 and 360 sp">
              <cpui-spin-row title="Width" subtitle="sp" [min]="220" [max]="360" [step]="10"
                            [value]="sidebarWidth() ?? 240" (valueChange)="sidebarWidth.set($event)" />
              <cpui-button-row title="Reset to Default" (activated)="sidebarWidth.set(null)" />
            </cpui-preferences-group>
          </cpui-preferences-page>
        </cpui-toolbar-view>
      </ng-template>
    </cpui-preferences-dialog>
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly shortcuts = inject(CpuiShortcutsDialogService);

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
    const registry = inject(CpuiShortcutRegistry);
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
