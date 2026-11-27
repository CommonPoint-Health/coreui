// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { AdwBreadcrumbs, type AdwBreadcrumb } from 'adwaita-clinical/breadcrumbs';
import { AdwButton, AdwToggleButton } from 'adwaita-clinical/button';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarStart, AdwHeaderBarTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import {
  AdwNavigationPage,
  AdwNavigationPageContent,
  AdwNavigationSplitView,
  AdwNavigationView,
  AdwOverlaySplitView,
  AdwSplitContent,
  AdwSplitSidebar,
} from 'adwaita-clinical/navigation';
import {
  AdwSidebar,
  AdwSidebarItem,
  AdwSidebarItemPrefix,
  AdwSidebarItemSuffix,
  AdwSidebarPlaceholder,
  AdwSidebarPrefix,
  AdwSidebarSection,
  AdwSidebarSuffix,
} from 'adwaita-clinical/sidebar';
import { AdwPaginator } from 'adwaita-clinical/paginator';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import {
  AdwTabBar,
  AdwTabBarEnd,
  AdwTabBarStart,
  AdwTabButton,
  AdwTabOverview,
  AdwTabPage,
  AdwTabView,
  type TabPageReorder,
} from 'adwaita-clinical/tab-view';
import {
  AdwActionBar,
  AdwActionBarEnd,
  AdwActionBarStart,
  AdwBottomBar,
  AdwSearchBar,
  AdwToolbar,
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
  AdwViewSwitcherSidebar,
} from 'adwaita-clinical/view-stack';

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
    AdwBreadcrumbs,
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
    AdwNavigationSplitView,
    AdwNavigationView,
    AdwOverlaySplitView,
    AdwPaginator,
    AdwPopoverMenu,
    AdwRowSuffix,
    AdwSearchBar,
    AdwSearchEntry,
    AdwSidebar,
    AdwSidebarItem,
    AdwSidebarItemPrefix,
    AdwSidebarItemSuffix,
    AdwSidebarPlaceholder,
    AdwSidebarPrefix,
    AdwSidebarSection,
    AdwSidebarSuffix,
    AdwSplitContent,
    AdwSplitSidebar,
    AdwStackSwitcher,
    AdwStatusPage,
    AdwTabBar,
    AdwTabBarEnd,
    AdwTabBarStart,
    AdwTabButton,
    AdwTabOverview,
    AdwTabPage,
    AdwTabView,
    AdwToggleButton,
    AdwToolbar,
    AdwToolbarView,
    AdwTooltip,
    AdwTopBar,
    AdwViewStack,
    AdwViewStackPage,
    AdwViewStackPageContent,
    AdwViewSwitcher,
    AdwViewSwitcherBar,
    AdwViewSwitcherSidebar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="nv-nav">
        <h2 class="title-4" id="nv-nav">Navigation view</h2>
        <p class="dimmed">Push pages by activating rows. Escape, Alt+Left and the back button pop. Stack: {{ stack().join(' › ') }}</p>
        <div class="demo-stage demo-tall">
          <adw-navigation-view #nav class="demo-grow" [(navigationStack)]="stack">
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
                  <adw-status-page iconName="results-multiple-symbolic" title="Results" description="Created when pushed, destroyed when popped" compact />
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
            <adw-view-stack #stack1 enableTransitions [(activePage)]="activePage">
              <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
                <adw-status-page iconName="go-home-symbolic" title="Summary" compact />
              </adw-view-stack-page>
              <adw-view-stack-page name="results" title="Results" iconName="results-multiple-symbolic" [badgeNumber]="3">
                <adw-status-page iconName="results-multiple-symbolic" title="Results" description="3 new results" compact />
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

      <section class="demo-section" aria-labelledby="nv-split">
        <h2 class="title-4" id="nv-split">Resizable split view and view switcher sidebar</h2>
        <p class="dimmed">
          Drag the sidebar's edge, or focus it and use the arrow keys (Ctrl or Page Up / Down for 75px, Home / End for the
          limits, Escape to undo). Sidebar width: {{ splitWidth() === null ? 'default' : splitWidth() + 'sp' }}
        </p>
        <div class="demo-row">
          <button adw-button flat [disabled]="splitWidth() === null" (click)="splitWidth.set(null)">Reset Width</button>
        </div>
        <div class="demo-stage demo-tall">
          <adw-navigation-split-view class="demo-grow" resizable [(sidebarWidth)]="splitWidth"
                                     [minSidebarWidth]="160" [maxSidebarWidth]="400">
            <adw-navigation-page adwSplitSidebar title="Chart">
              <adw-toolbar-view class="demo-grow">
                <adw-header-bar adwTopBar />
                <adw-view-switcher-sidebar class="demo-grow" [stack]="stack2" label="Chart sections" />
              </adw-toolbar-view>
            </adw-navigation-page>
            <adw-navigation-page adwSplitContent [title]="sectionTitles[section() ?? ''] ?? 'Chart'">
              <adw-toolbar-view class="demo-grow">
                <adw-header-bar adwTopBar />
                <adw-view-stack #stack2 [(activePage)]="section">
                  <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
                    <adw-status-page iconName="go-home-symbolic" title="Summary" compact />
                  </adw-view-stack-page>
                  <adw-view-stack-page name="results" title="Results" iconName="results-multiple-symbolic" [badgeNumber]="2"
                                       startsSection sectionTitle="Clinical">
                    <adw-status-page iconName="results-multiple-symbolic" title="Results" description="2 unread" compact />
                  </adw-view-stack-page>
                  <adw-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
                    <adw-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
                  </adw-view-stack-page>
                  <adw-view-stack-page name="notes" title="Notes" iconName="document-edit-symbolic">
                    <adw-status-page iconName="document-edit-symbolic" title="Notes" compact />
                  </adw-view-stack-page>
                </adw-view-stack>
              </adw-toolbar-view>
            </adw-navigation-page>
          </adw-navigation-split-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-tabs">
        <h2 class="title-4" id="nv-tabs">Tabs</h2>
        <p class="dimmed">
          Close with the × button, middle click or Delete; reorder by dragging or Ctrl+Shift+arrows; right-click a tab for its
          menu. The tab button at the start opens the tab overview.
        </p>
        <div class="demo-stage demo-tall">
          <adw-tab-overview #overview="adwTabOverview" class="demo-grow" [view]="tabs" title="Open Charts" enableNewTab
                            (createTab)="addChart()">
          <div class="demo-column demo-grow">
          <adw-tab-bar [view]="tabs" label="Open charts">
            <button adw-tab-button flat adwTabBarStart [view]="tabs" [overview]="overview"></button>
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
          </adw-tab-overview>
        </div>
        <adw-popover-menu #tabMenu aria-label="Tab">
          <button adw-menu-item (activated)="togglePin(tabs.menuPage()?.name())">Pin or Unpin</button>
          <button adw-menu-item (activated)="tabs.closeOtherPages(tabs.menuPage()!)">Close Other Tabs</button>
        </adw-popover-menu>
      </section>

      <section class="demo-section" aria-labelledby="nv-overlay">
        <h2 class="title-4" id="nv-overlay">Overlay split view, sidebar search, toolbar, search bar and action bar</h2>
        <div class="demo-stage demo-tall">
          <adw-overlay-split-view #ov="adwOverlaySplitView" class="demo-grow" [(showSidebar)]="showOutline">
            <nav adwSplitSidebar aria-label="Outline" class="demo-column">
              <adw-sidebar label="Outline" [(selected)]="outline" [filter]="outlineFilter()"
                           (activated)="showOutline.set(ov.isCollapsed() ? false : showOutline())">
                <adw-search-entry adwSidebarPrefix class="demo-sidebar-search">
                  <input adw-entry type="search" aria-label="Filter sections" placeholder="Filter sections"
                         [value]="outlineQuery()" (input)="outlineQuery.set($any($event.target).value)" />
                </adw-search-entry>
                <adw-sidebar-section>
                  <adw-sidebar-item title="History">
                    <ng-template adwSidebarItemPrefix><adw-icon name="object-select-symbolic" class="success" /></ng-template>
                  </adw-sidebar-item>
                  <adw-sidebar-item title="Examination">
                    <ng-template adwSidebarItemSuffix><span class="dimmed numeric">2</span></ng-template>
                  </adw-sidebar-item>
                  <adw-sidebar-item title="Plan" />
                </adw-sidebar-section>
                <adw-status-page adwSidebarPlaceholder compact iconName="edit-find-symbolic" title="No Sections" />
                <div adwSidebarSuffix class="demo-sidebar-suffix">
                  <button adw-button flat>
                    <adw-icon name="list-add-symbolic" /> Add Section
                  </button>
                </div>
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
              <adw-toolbar adwTopBar label="Editing">
                <button adw-button aria-label="Cut" adwTooltip="Cut"><adw-icon name="edit-cut-symbolic" /></button>
                <button adw-button aria-label="Copy" adwTooltip="Copy"><adw-icon name="edit-copy-symbolic" /></button>
                <button adw-button aria-label="Paste" adwTooltip="Paste"><adw-icon name="edit-paste-symbolic" /></button>
                <button adw-toggle-button aria-label="Bulleted List" adwTooltip="Bulleted List" [(active)]="bullets">
                  <adw-icon name="view-list-bullet-symbolic" />
                </button>
              </adw-toolbar>
              <adw-search-bar adwTopBar [(searchModeEnabled)]="searching" showCloseButton>
                <adw-search-entry>
                  <input adw-entry type="search" aria-label="Search note" placeholder="Search note" />
                </adw-search-entry>
              </adw-search-bar>
              <adw-status-page iconName="text-symbolic" [title]="outlineTitles[outline()] ?? 'Note'" compact />
              <adw-action-bar adwBottomBar>
                <button adw-button adwActionBarStart>Discard</button>
                <button adw-button adwActionBarEnd variant="suggested">Sign</button>
              </adw-action-bar>
            </adw-toolbar-view>
          </adw-overlay-split-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-crumbs">
        <h2 class="title-4" id="nv-crumbs">Breadcrumbs</h2>
        <p class="dimmed">Links use the router. In narrow space the middle locations fold into a menu.</p>
        <nav adw-breadcrumbs [items]="crumbs"></nav>
        <div class="demo-narrow"><nav adw-breadcrumbs aria-label="Breadcrumb (narrow)" [items]="crumbs"></nav></div>
      </section>

      <section class="demo-section" aria-labelledby="nv-pages">
        <h2 class="title-4" id="nv-pages">Paginator</h2>
        <div class="card demo-pad"><adw-paginator [length]="results" [(page)]="page" [(pageSize)]="pageSize" /></div>
        <div class="card demo-pad demo-narrow"><adw-paginator compact aria-label="Results, compact" [length]="results" [(page)]="page" /></div>
        <p class="dimmed">Showing {{ firstResult() }}–{{ lastResult() }} of {{ results }} · page {{ page() }}, {{ pageSize() }} per page</p>
      </section>
    </div>
  `,
  styles: `
    .demo-tall { block-size: 420px; }
    .demo-grow { flex: 1 1 auto; min-block-size: 0; }
    .demo-pad { padding: 12px; }
    .demo-column { display: flex; flex-direction: column; }
    .demo-sidebar-search { margin: 6px; }
    .demo-sidebar-suffix { padding: 6px; }
    .demo-narrow { max-inline-size: 22rem; }
  `,
})
export class NavigationPage {
  protected readonly crumbs: AdwBreadcrumb[] = [
    { label: 'Overview', link: ['/overview'], icon: 'go-home-symbolic' },
    { label: 'Patients', link: ['/data'] },
    { label: 'Alvarez, Rosa', link: ['/lists'] },
    { label: 'Encounters', link: ['/forms'] },
    { label: '2026-11-24 office visit' },
  ];
  protected readonly results = 312;
  protected readonly page = signal(1);
  protected readonly pageSize = signal(25);
  protected readonly firstResult = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly lastResult = computed(() => Math.min(this.results, this.page() * this.pageSize()));

  protected readonly stack = signal<string[]>(['list']);
  protected readonly activePage = signal<string | null>('summary');
  protected readonly showOutline = signal(true);
  protected readonly outline = signal(0);
  protected readonly searching = signal(false);
  protected readonly outlineTitles = ['History', 'Examination', 'Plan'];
  protected readonly outlineQuery = signal('');
  protected readonly outlineFilter = computed(() => {
    const query = this.outlineQuery().trim().toLowerCase();
    return query ? (item: AdwSidebarItem) => item.title().toLowerCase().includes(query) : null;
  });
  protected readonly bullets = signal(false);
  protected readonly splitWidth = signal<number | null>(null);
  protected readonly section = signal<string | null>('summary');
  protected readonly sectionTitles: Record<string, string> = {
    summary: 'Summary',
    results: 'Results',
    orders: 'Orders',
    notes: 'Notes',
  };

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
  }

  protected closeChart(id: string): void {
    this.charts.update((c) => c.filter((x) => x.id !== id));
  }

  protected reorder(event: TabPageReorder): void {
    const order = event.order;
    this.charts.update((c) => [...c].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
  }

  protected togglePin(id: string | undefined): void {
    if (!id) return;
    this.charts.update((c) => {
      const next = c.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x));
      return [...next.filter((x) => x.pinned), ...next.filter((x) => !x.pinned)];
    });
  }
}
