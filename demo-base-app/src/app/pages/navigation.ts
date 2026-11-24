// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarStart, AdwHeaderBarTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import {
  AdwNavigationPage,
  AdwNavigationPageContent,
  AdwNavigationView,
  AdwOverlaySplitView,
  AdwSplitContent,
  AdwSplitSidebar,
} from 'adwaita-clinical/navigation';
import { AdwSidebar, AdwSidebarItem, AdwSidebarSection } from 'adwaita-clinical/sidebar';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwTabBar, AdwTabBarEnd, AdwTabPage, AdwTabView, type TabPageReorder } from 'adwaita-clinical/tab-view';
import {
  AdwActionBar,
  AdwActionBarEnd,
  AdwActionBarStart,
  AdwBottomBar,
  AdwSearchBar,
  AdwToolbarView,
  AdwTopBar,
} from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import {
  AdwInlineViewSwitcher,
  AdwStackSwitcher,
  AdwViewStack,
  AdwViewStackPage,
  AdwViewStackPageContent,
  AdwViewSwitcher,
  AdwViewSwitcherBar,
} from 'adwaita-clinical/view-stack';
import { EventLog } from '../shared/event-log';

interface Chart {
  id: string;
  title: string;
  pinned?: boolean;
  attention?: boolean;
}

const NAMES = ['Carmen Ruiz', 'Dmitri Volkov', 'Emeka Obi', 'Fatima Khan', 'Grace Hopper', 'Hiro Tanaka'];

@Component({
  selector: 'demo-navigation-page',
  imports: [
    AdwActionBar,
    AdwActionBarEnd,
    AdwActionBarStart,
    AdwActionRow,
    AdwBottomBar,
    AdwBoxedList,
    AdwButton,
    AdwEntry,
    AdwHeaderBar,
    AdwHeaderBarEnd,
    AdwHeaderBarStart,
    AdwHeaderBarTitle,
    AdwIcon,
    AdwInlineViewSwitcher,
    AdwMenuItem,
    AdwNavigationPage,
    AdwNavigationPageContent,
    AdwNavigationView,
    AdwOverlaySplitView,
    AdwPopoverMenu,
    AdwRowSuffix,
    AdwSearchBar,
    AdwSearchEntry,
    AdwSidebar,
    AdwSidebarItem,
    AdwSidebarSection,
    AdwSplitContent,
    AdwSplitSidebar,
    AdwStackSwitcher,
    AdwStatusPage,
    AdwTabBar,
    AdwTabBarEnd,
    AdwTabPage,
    AdwTabView,
    AdwToolbarView,
    AdwTooltip,
    AdwTopBar,
    AdwViewStack,
    AdwViewStackPage,
    AdwViewStackPageContent,
    AdwViewSwitcher,
    AdwViewSwitcherBar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="nv-nav">
        <h2 class="title-4" id="nv-nav">Navigation view</h2>
        <p class="dimmed">Push pages by activating rows. Escape, Alt+Left and the back button pop. Stack: {{ stack().join(' › ') }}</p>
        <div class="demo-stage demo-tall">
          <adw-navigation-view #nav class="demo-grow" [(navigationStack)]="stack"
                               (pushed)="log.log('Navigation', 'pushed', $event.tag())"
                               (popped)="log.log('Navigation', 'popped', $event.tag())">
            <adw-navigation-page title="Patients" tag="list">
              <adw-toolbar-view class="demo-grow">
                <adw-header-bar adwTopBar />
                <div class="demo-pad">
                  <adw-boxed-list>
                    <adw-action-row title="Ada Lovelace" subtitle="MRN 1001" activatable (activated)="nav.push('chart')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                    <adw-action-row title="Ben Franklin" subtitle="MRN 1002" activatable (activated)="nav.push('chart')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                  </adw-boxed-list>
                </div>
              </adw-toolbar-view>
            </adw-navigation-page>
            <adw-navigation-page title="Chart" tag="chart">
              <adw-toolbar-view class="demo-grow">
                <adw-header-bar adwTopBar />
                <div class="demo-pad">
                  <adw-boxed-list>
                    <adw-action-row title="Results" activatable (activated)="nav.push('results')">
                      <adw-icon adwRowSuffix name="go-next-symbolic" />
                    </adw-action-row>
                  </adw-boxed-list>
                </div>
              </adw-toolbar-view>
            </adw-navigation-page>
            <adw-navigation-page title="Results" tag="results">
              <ng-template adwNavigationPageContent>
                <adw-toolbar-view class="demo-grow">
                  <adw-header-bar adwTopBar />
                  <adw-status-page iconName="beaker-symbolic" title="Results" description="Created when pushed, destroyed when popped" compact />
                </adw-toolbar-view>
              </ng-template>
            </adw-navigation-page>
          </adw-navigation-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-stack">
        <h2 class="title-4" id="nv-stack">View stack and switchers</h2>
        <p class="dimmed">Four switchers drive one stack. Active page: {{ activePage() }}</p>
        <div class="demo-row">
          <adw-inline-view-switcher [stack]="stack1" aria-label="Chart, inline" />
          <adw-stack-switcher [stack]="stack1" aria-label="Chart, stack switcher" />
        </div>
        <div class="demo-stage demo-tall">
          <adw-toolbar-view class="demo-grow" topBarStyle="raised" bottomBarStyle="raised">
            <adw-header-bar adwTopBar centeringPolicy="strict">
              <adw-view-switcher adwHeaderBarTitle [stack]="stack1" policy="wide" aria-label="Chart" />
            </adw-header-bar>
            <adw-view-stack #stack1 enableTransitions [(activePage)]="activePage" (activePageChange)="log.log('Navigation', 'view stack page', $event)">
              <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
                <adw-status-page iconName="go-home-symbolic" title="Summary" compact />
              </adw-view-stack-page>
              <adw-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="3">
                <adw-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
              </adw-view-stack-page>
              <adw-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
                <adw-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
              </adw-view-stack-page>
              <adw-view-stack-page name="notes" title="Notes" iconName="document-edit-symbolic">
                <ng-template adwViewStackPageContent>
                  <adw-status-page iconName="document-edit-symbolic" title="Notes" description="Created when first shown" compact />
                </ng-template>
              </adw-view-stack-page>
            </adw-view-stack>
            <adw-view-switcher-bar adwBottomBar [stack]="stack1" reveal aria-label="Chart, bottom bar" />
          </adw-toolbar-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-tabs">
        <h2 class="title-4" id="nv-tabs">Tabs</h2>
        <p class="dimmed">Close with the × button, middle click or Delete; reorder by dragging or Ctrl+Shift+arrows; right-click a tab for its menu.</p>
        <div class="demo-stage demo-tall">
          <adw-tab-bar [view]="tabs" label="Open charts">
            <button adw-button flat adwTabBarEnd aria-label="New Tab" adwTooltip="New Tab" (click)="addChart()">
              <adw-icon name="list-add-symbolic" />
            </button>
          </adw-tab-bar>
          <adw-tab-view #tabs class="demo-grow" [(selected)]="selectedChart" [menuModel]="tabMenu"
                        (closePage)="closeChart($event.name())" (pageReordered)="reorder($event)">
            @for (chart of charts(); track chart.id) {
              <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [needsAttention]="!!chart.attention"
                            [iconName]="chart.pinned ? 'view-pin-symbolic' : 'person-symbolic'">
                <adw-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
              </adw-tab-page>
            }
          </adw-tab-view>
        </div>
        <adw-popover-menu #tabMenu aria-label="Tab">
          <button adw-menu-item (activated)="togglePin(tabs.menuPage()?.name())">Pin or Unpin</button>
          <button adw-menu-item (activated)="tabs.closeOtherPages(tabs.menuPage()!)">Close Other Tabs</button>
        </adw-popover-menu>
      </section>

      <section class="demo-section" aria-labelledby="nv-overlay">
        <h2 class="title-4" id="nv-overlay">Overlay split view, search bar and action bar</h2>
        <div class="demo-stage demo-tall">
          <adw-overlay-split-view #ov="adwOverlaySplitView" class="demo-grow" [(showSidebar)]="showOutline">
            <nav adwSplitSidebar aria-label="Outline" class="demo-column">
              <adw-sidebar label="Outline" [(selected)]="outline" (activated)="showOutline.set(ov.isCollapsed() ? false : showOutline())">
                <adw-sidebar-section>
                  <adw-sidebar-item title="History" />
                  <adw-sidebar-item title="Examination" />
                  <adw-sidebar-item title="Plan" />
                </adw-sidebar-section>
              </adw-sidebar>
            </nav>
            <adw-toolbar-view adwSplitContent class="demo-grow">
              <adw-header-bar adwTopBar title="Progress Note">
                <button adw-button adwHeaderBarStart aria-label="Show Outline" adwTooltip="Show Outline"
                        [attr.aria-pressed]="showOutline()" (click)="showOutline.set(!showOutline())">
                  <adw-icon name="sidebar-left-symbolic" />
                </button>
                <button adw-button adwHeaderBarEnd aria-label="Search" adwTooltip="Search"
                        [attr.aria-pressed]="searching()" (click)="searching.set(!searching())">
                  <adw-icon name="edit-find-symbolic" />
                </button>
              </adw-header-bar>
              <adw-search-bar adwTopBar [(searchModeEnabled)]="searching" showCloseButton>
                <adw-search-entry (searchChanged)="log.log('Navigation', 'note search', $event)">
                  <input adw-entry type="search" aria-label="Search note" placeholder="Search note" />
                </adw-search-entry>
              </adw-search-bar>
              <adw-status-page iconName="text-symbolic" [title]="outlineTitles[outline()] ?? 'Note'" compact />
              <adw-action-bar adwBottomBar>
                <button adw-button adwActionBarStart (click)="log.log('Navigation', 'action bar: Discard')">Discard</button>
                <button adw-button adwActionBarEnd variant="suggested" (click)="log.log('Navigation', 'action bar: Sign')">Sign</button>
              </adw-action-bar>
            </adw-toolbar-view>
          </adw-overlay-split-view>
        </div>
      </section>
    </div>
  `,
  styles: `
    .demo-tall { block-size: 420px; }
    .demo-grow { flex: 1 1 auto; min-block-size: 0; }
    .demo-pad { padding: 12px; }
    .demo-column { display: flex; flex-direction: column; }
  `,
})
export class NavigationPage {
  protected readonly log = inject(EventLog);
  protected readonly stack = signal<string[]>(['list']);
  protected readonly activePage = signal<string | null>('summary');
  protected readonly showOutline = signal(true);
  protected readonly outline = signal(0);
  protected readonly searching = signal(false);
  protected readonly outlineTitles = ['History', 'Examination', 'Plan'];

  private nextName = 0;
  protected readonly charts = signal<Chart[]>([
    { id: 'inbox', title: 'Inbox', pinned: true },
    { id: 'ada', title: 'Ada Lovelace' },
    { id: 'ben', title: 'Ben Franklin', attention: true },
  ]);
  protected readonly selectedChart = signal<string | null>('ada');

  protected addChart(): void {
    const title = NAMES[this.nextName++ % NAMES.length]!;
    const id = `${title.toLowerCase().replace(/\W+/g, '-')}-${this.nextName}`;
    this.charts.update((c) => [...c, { id, title }]);
    this.selectedChart.set(id);
    this.log.log('Navigation', 'tab opened', title);
  }

  protected closeChart(id: string): void {
    this.charts.update((c) => c.filter((x) => x.id !== id));
    this.log.log('Navigation', 'tab closed', id);
  }

  protected reorder(event: TabPageReorder): void {
    const order = event.order;
    this.charts.update((c) => [...c].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
    this.log.log('Navigation', 'tabs reordered', order);
  }

  protected togglePin(id: string | undefined): void {
    if (!id) return;
    this.charts.update((c) => {
      const next = c.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x));
      return [...next.filter((x) => x.pinned), ...next.filter((x) => !x.pinned)];
    });
  }
}
