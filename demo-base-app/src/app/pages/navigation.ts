// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CpuiBreadcrumbs, type CpuiBreadcrumb } from 'commonpoint-health-coreui/breadcrumbs';
import { CpuiButton, CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiHeaderBar, CpuiHeaderBarEnd, CpuiHeaderBarStart, CpuiHeaderBarTitle } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import {
  CpuiNavigationPage,
  CpuiNavigationPageContent,
  CpuiNavigationSplitView,
  CpuiNavigationView,
  CpuiOverlaySplitView,
  CpuiSplitContent,
  CpuiSplitSidebar,
} from 'commonpoint-health-coreui/navigation';
import {
  CpuiSidebar,
  CpuiSidebarItem,
  CpuiSidebarItemPrefix,
  CpuiSidebarItemSuffix,
  CpuiSidebarPlaceholder,
  CpuiSidebarPrefix,
  CpuiSidebarSection,
  CpuiSidebarSuffix,
} from 'commonpoint-health-coreui/sidebar';
import { CpuiPaginator } from 'commonpoint-health-coreui/paginator';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import {
  CpuiTabBar,
  CpuiTabBarEnd,
  CpuiTabBarStart,
  CpuiTabButton,
  CpuiTabOverview,
  CpuiTabPage,
  CpuiTabView,
  type TabPageReorder,
} from 'commonpoint-health-coreui/tab-view';
import {
  CpuiActionBar,
  CpuiActionBarEnd,
  CpuiActionBarStart,
  CpuiBottomBar,
  CpuiSearchBar,
  CpuiToolbar,
  CpuiToolbarView,
  CpuiTopBar,
} from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
import {
  CpuiInlineViewSwitcher,
  CpuiStackSwitcher,
  CpuiViewStack,
  CpuiViewStackPage,
  CpuiViewStackPageContent,
  CpuiViewSwitcher,
  CpuiViewSwitcherBar,
  CpuiViewSwitcherSidebar,
} from 'commonpoint-health-coreui/view-stack';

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
    CpuiActionBar,
    CpuiActionBarEnd,
    CpuiActionBarStart,
    CpuiBreadcrumbs,
    CpuiActionRow,
    CpuiBottomBar,
    CpuiBoxedList,
    CpuiButton,
    CpuiEntry,
    CpuiHeaderBar,
    CpuiHeaderBarEnd,
    CpuiHeaderBarStart,
    CpuiHeaderBarTitle,
    CpuiIcon,
    CpuiInlineViewSwitcher,
    CpuiMenuItem,
    CpuiNavigationPage,
    CpuiNavigationPageContent,
    CpuiNavigationSplitView,
    CpuiNavigationView,
    CpuiOverlaySplitView,
    CpuiPaginator,
    CpuiPopoverMenu,
    CpuiRowSuffix,
    CpuiSearchBar,
    CpuiSearchEntry,
    CpuiSidebar,
    CpuiSidebarItem,
    CpuiSidebarItemPrefix,
    CpuiSidebarItemSuffix,
    CpuiSidebarPlaceholder,
    CpuiSidebarPrefix,
    CpuiSidebarSection,
    CpuiSidebarSuffix,
    CpuiSplitContent,
    CpuiSplitSidebar,
    CpuiStackSwitcher,
    CpuiStatusPage,
    CpuiTabBar,
    CpuiTabBarEnd,
    CpuiTabBarStart,
    CpuiTabButton,
    CpuiTabOverview,
    CpuiTabPage,
    CpuiTabView,
    CpuiToggleButton,
    CpuiToolbar,
    CpuiToolbarView,
    CpuiTooltip,
    CpuiTopBar,
    CpuiViewStack,
    CpuiViewStackPage,
    CpuiViewStackPageContent,
    CpuiViewSwitcher,
    CpuiViewSwitcherBar,
    CpuiViewSwitcherSidebar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="nv-nav">
        <h2 class="title-4" id="nv-nav">Navigation view</h2>
        <p class="dimmed">Push pages by activating rows. Escape, Alt+Left and the back button pop. Stack: {{ stack().join(' › ') }}</p>
        <div class="demo-stage demo-tall">
          <cpui-navigation-view #nav class="demo-grow" [(navigationStack)]="stack">
            <cpui-navigation-page title="Patients" tag="list">
              <cpui-toolbar-view class="demo-grow">
                <cpui-header-bar cpuiTopBar />
                <div class="demo-pad">
                  <cpui-boxed-list>
                    <cpui-action-row title="Ada Lovelace" subtitle="MRN 1001" activatable (activated)="nav.push('chart')">
                      <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                    </cpui-action-row>
                    <cpui-action-row title="Ben Franklin" subtitle="MRN 1002" activatable (activated)="nav.push('chart')">
                      <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                    </cpui-action-row>
                  </cpui-boxed-list>
                </div>
              </cpui-toolbar-view>
            </cpui-navigation-page>
            <cpui-navigation-page title="Chart" tag="chart">
              <cpui-toolbar-view class="demo-grow">
                <cpui-header-bar cpuiTopBar />
                <div class="demo-pad">
                  <cpui-boxed-list>
                    <cpui-action-row title="Results" activatable (activated)="nav.push('results')">
                      <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                    </cpui-action-row>
                  </cpui-boxed-list>
                </div>
              </cpui-toolbar-view>
            </cpui-navigation-page>
            <cpui-navigation-page title="Results" tag="results">
              <ng-template cpuiNavigationPageContent>
                <cpui-toolbar-view class="demo-grow">
                  <cpui-header-bar cpuiTopBar />
                  <cpui-status-page iconName="beaker-symbolic" title="Results" description="Created when pushed, destroyed when popped" compact />
                </cpui-toolbar-view>
              </ng-template>
            </cpui-navigation-page>
          </cpui-navigation-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-stack">
        <h2 class="title-4" id="nv-stack">View stack and switchers</h2>
        <p class="dimmed">Four switchers drive one stack. Active page: {{ activePage() }}</p>
        <div class="demo-row">
          <cpui-inline-view-switcher [stack]="stack1" aria-label="Chart, inline" />
          <cpui-stack-switcher [stack]="stack1" aria-label="Chart, stack switcher" />
        </div>
        <div class="demo-stage demo-tall">
          <cpui-toolbar-view class="demo-grow" topBarStyle="raised" bottomBarStyle="raised">
            <cpui-header-bar cpuiTopBar centeringPolicy="strict">
              <cpui-view-switcher cpuiHeaderBarTitle [stack]="stack1" policy="wide" aria-label="Chart" />
            </cpui-header-bar>
            <cpui-view-stack #stack1 enableTransitions [(activePage)]="activePage">
              <cpui-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
                <cpui-status-page iconName="go-home-symbolic" title="Summary" compact />
              </cpui-view-stack-page>
              <cpui-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="3">
                <cpui-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
              </cpui-view-stack-page>
              <cpui-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
                <cpui-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
              </cpui-view-stack-page>
              <cpui-view-stack-page name="notes" title="Notes" iconName="document-edit-symbolic">
                <ng-template cpuiViewStackPageContent>
                  <cpui-status-page iconName="document-edit-symbolic" title="Notes" description="Created when first shown" compact />
                </ng-template>
              </cpui-view-stack-page>
            </cpui-view-stack>
            <cpui-view-switcher-bar cpuiBottomBar [stack]="stack1" revealed aria-label="Chart, bottom bar" />
          </cpui-toolbar-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-split">
        <h2 class="title-4" id="nv-split">Resizable split view and view switcher sidebar</h2>
        <p class="dimmed">
          Drag the sidebar's edge, or focus it and use the arrow keys (Ctrl or Page Up / Down for 75px, Home / End for the
          limits, Escape to undo). Sidebar width: {{ splitWidth() === null ? 'default' : splitWidth() + 'sp' }}
        </p>
        <div class="demo-row">
          <button cpui-button flat [disabled]="splitWidth() === null" (click)="splitWidth.set(null)">Reset Width</button>
        </div>
        <div class="demo-stage demo-tall">
          <cpui-navigation-split-view class="demo-grow" resizable [(sidebarWidth)]="splitWidth"
                                     [minSidebarWidth]="160" [maxSidebarWidth]="400">
            <cpui-navigation-page cpuiSplitSidebar title="Chart">
              <cpui-toolbar-view class="demo-grow">
                <cpui-header-bar cpuiTopBar />
                <cpui-view-switcher-sidebar class="demo-grow" [stack]="stack2" aria-label="Chart sections" />
              </cpui-toolbar-view>
            </cpui-navigation-page>
            <cpui-navigation-page cpuiSplitContent [title]="sectionTitles[section() ?? ''] ?? 'Chart'">
              <cpui-toolbar-view class="demo-grow">
                <cpui-header-bar cpuiTopBar />
                <cpui-view-stack #stack2 [(activePage)]="section">
                  <cpui-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
                    <cpui-status-page iconName="go-home-symbolic" title="Summary" compact />
                  </cpui-view-stack-page>
                  <cpui-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="2"
                                       startsSection sectionTitle="Clinical">
                    <cpui-status-page iconName="beaker-symbolic" title="Results" description="2 unread" compact />
                  </cpui-view-stack-page>
                  <cpui-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
                    <cpui-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
                  </cpui-view-stack-page>
                  <cpui-view-stack-page name="notes" title="Notes" iconName="document-edit-symbolic">
                    <cpui-status-page iconName="document-edit-symbolic" title="Notes" compact />
                  </cpui-view-stack-page>
                </cpui-view-stack>
              </cpui-toolbar-view>
            </cpui-navigation-page>
          </cpui-navigation-split-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-tabs">
        <h2 class="title-4" id="nv-tabs">Tabs</h2>
        <p class="dimmed">
          Close with the × button, middle click or Delete; reorder by dragging or Ctrl+Shift+arrows; right-click a tab for its
          menu. The tab button at the start opens the tab overview.
        </p>
        <div class="demo-stage demo-tall">
          <cpui-tab-overview #overview="cpuiTabOverview" class="demo-grow" [view]="tabs" title="Open Charts" enableNewTab
                            (createTab)="addChart()">
          <div class="demo-column demo-grow">
          <cpui-tab-bar [view]="tabs" aria-label="Open charts">
            <button cpui-tab-button flat cpuiTabBarStart [view]="tabs" [overview]="overview"></button>
            <button cpui-button flat cpuiTabBarEnd aria-label="New Tab" cpuiTooltip="New Tab" (click)="addChart()">
              <cpui-icon name="list-add-symbolic" />
            </button>
          </cpui-tab-bar>
          <cpui-tab-view #tabs class="demo-grow" [(selected)]="selectedChart" [menu]="tabMenu"
                        (closePage)="closeChart($event.name())" (pageReordered)="reorder($event)">
            @for (chart of charts(); track chart.id) {
              <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [needsAttention]="!!chart.attention"
                            [iconName]="chart.pinned ? 'view-pin-symbolic' : 'person-symbolic'">
                <cpui-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
              </cpui-tab-page>
            }
          </cpui-tab-view>
          </div>
          </cpui-tab-overview>
        </div>
        <cpui-popover-menu #tabMenu aria-label="Tab">
          <button cpui-menu-item (activated)="togglePin(tabs.menuPage()?.name())">Pin or Unpin</button>
          <button cpui-menu-item (activated)="tabs.closeOtherPages(tabs.menuPage()!)">Close Other Tabs</button>
        </cpui-popover-menu>
      </section>

      <section class="demo-section" aria-labelledby="nv-overlay">
        <h2 class="title-4" id="nv-overlay">Overlay split view, sidebar search, toolbar, search bar and action bar</h2>
        <div class="demo-stage demo-tall">
          <cpui-overlay-split-view #ov="cpuiOverlaySplitView" class="demo-grow" [(showSidebar)]="showOutline">
            <nav cpuiSplitSidebar aria-label="Outline" class="demo-column">
              <cpui-sidebar aria-label="Outline" [(selected)]="outline" [filter]="outlineFilter()"
                           (activated)="showOutline.set(ov.isCollapsed() ? false : showOutline())">
                <cpui-search-entry cpuiSidebarPrefix class="demo-sidebar-search">
                  <input cpui-entry type="search" aria-label="Filter sections" placeholder="Filter sections"
                         [value]="outlineQuery()" (input)="outlineQuery.set($any($event.target).value)" />
                </cpui-search-entry>
                <cpui-sidebar-section>
                  <cpui-sidebar-item title="History">
                    <ng-template cpuiSidebarItemPrefix><cpui-icon name="object-select-symbolic" class="success" /></ng-template>
                  </cpui-sidebar-item>
                  <cpui-sidebar-item title="Examination">
                    <ng-template cpuiSidebarItemSuffix><span class="dimmed numeric">2</span></ng-template>
                  </cpui-sidebar-item>
                  <cpui-sidebar-item title="Plan" />
                </cpui-sidebar-section>
                <cpui-status-page cpuiSidebarPlaceholder compact iconName="edit-find-symbolic" title="No Sections" />
                <div cpuiSidebarSuffix class="demo-sidebar-suffix">
                  <button cpui-button flat>
                    <cpui-icon name="list-add-symbolic" /> Add Section
                  </button>
                </div>
              </cpui-sidebar>
            </nav>
            <cpui-toolbar-view cpuiSplitContent class="demo-grow">
              <cpui-header-bar cpuiTopBar title="Progress Note">
                <button cpui-button cpuiHeaderBarStart aria-label="Show Outline" cpuiTooltip="Show Outline"
                        [attr.aria-pressed]="showOutline()" (click)="showOutline.set(!showOutline())">
                  <cpui-icon name="sidebar-left-symbolic" />
                </button>
                <button cpui-button cpuiHeaderBarEnd aria-label="Search" cpuiTooltip="Search"
                        [attr.aria-pressed]="searching()" (click)="searching.set(!searching())">
                  <cpui-icon name="edit-find-symbolic" />
                </button>
              </cpui-header-bar>
              <cpui-toolbar cpuiTopBar aria-label="Editing">
                <button cpui-button aria-label="Cut" cpuiTooltip="Cut"><cpui-icon name="edit-cut-symbolic" /></button>
                <button cpui-button aria-label="Copy" cpuiTooltip="Copy"><cpui-icon name="edit-copy-symbolic" /></button>
                <button cpui-button aria-label="Paste" cpuiTooltip="Paste"><cpui-icon name="edit-paste-symbolic" /></button>
                <button cpui-toggle-button aria-label="Bulleted List" cpuiTooltip="Bulleted List" [(active)]="bullets">
                  <cpui-icon name="view-list-bullet-symbolic" />
                </button>
              </cpui-toolbar>
              <cpui-search-bar cpuiTopBar [(searchModeEnabled)]="searching" showCloseButton>
                <cpui-search-entry>
                  <input cpui-entry type="search" aria-label="Search note" placeholder="Search note" />
                </cpui-search-entry>
              </cpui-search-bar>
              <cpui-status-page iconName="text-symbolic" [title]="outlineTitles[outline()] ?? 'Note'" compact />
              <cpui-action-bar cpuiBottomBar>
                <button cpui-button cpuiActionBarStart>Discard</button>
                <button cpui-button cpuiActionBarEnd variant="suggested">Sign</button>
              </cpui-action-bar>
            </cpui-toolbar-view>
          </cpui-overlay-split-view>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="nv-crumbs">
        <h2 class="title-4" id="nv-crumbs">Breadcrumbs</h2>
        <p class="dimmed">Links use the router. In narrow space the middle locations fold into a menu.</p>
        <nav cpui-breadcrumbs [items]="crumbs"></nav>
        <div class="demo-narrow"><nav cpui-breadcrumbs aria-label="Breadcrumb (narrow)" [items]="crumbs"></nav></div>
      </section>

      <section class="demo-section" aria-labelledby="nv-pages">
        <h2 class="title-4" id="nv-pages">Paginator</h2>
        <div class="card demo-pad"><cpui-paginator [length]="results" [(page)]="page" [(pageSize)]="pageSize" /></div>
        <div class="card demo-pad demo-narrow"><cpui-paginator compact aria-label="Results, compact" [length]="results" [(page)]="page" /></div>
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
  protected readonly crumbs: CpuiBreadcrumb[] = [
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
    return query ? (item: CpuiSidebarItem) => item.title().toLowerCase().includes(query) : null;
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
