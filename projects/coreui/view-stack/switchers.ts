// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-view-switcher.c, adw-view-switcher-button.c, adw-view-switcher-bar.c,
// adw-inline-view-switcher.c and adw-view-switcher-sidebar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { CpuiIndicatorBin, __indicatorDescription as indicatorDescription, __indicatorLabel as indicatorLabel } from 'commonpoint-health-coreui/badge';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import {
  CpuiSidebar,
  CpuiSidebarItem,
  CpuiSidebarItemSuffix,
  CpuiSidebarPlaceholder,
  CpuiSidebarPrefix,
  CpuiSidebarSection,
  CpuiSidebarSuffix,
  type SidebarMode,
} from 'commonpoint-health-coreui/sidebar';
import { CpuiViewStack, type CpuiViewStackPage } from './view-stack';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiViewStackStyles } from './view-stack-styles';

/** The text on a badge: "999+" above 999, "" for 0. Internal. */
export function badgeLabel(n: number): string {
  return indicatorLabel(n);
}

/** What a screen reader hears about a page's badge (CpuiIndicatorBin:description). Internal. */
export function badgeDescription(page: CpuiViewStackPage): string {
  return indicatorDescription(page.badgeNumber(), page.needsAttention());
}

/**
 * The tab behaviour the view switchers share (APG Tabs, automatic
 * activation): one tab stop, the selected tab; Left / Right (mirrored in RTL)
 * and Home / End move and select. Internal.
 */
@Directive()
export abstract class CpuiViewSwitcherBase {
  private readonly dir = inject(Directionality);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly baseId = uniqueId('cpui-view-switcher');

  /** The stack whose pages this switcher shows (CpuiViewSwitcher:stack). */
  readonly stack = input.required<CpuiViewStack>();

  protected readonly pages = computed(() => this.stack().visiblePages());

  protected tabId(page: CpuiViewStackPage): string {
    return `${this.baseId}-${page.id}`;
  }

  protected isSelected(page: CpuiViewStackPage): boolean {
    return this.stack().visiblePage() === page;
  }

  protected description = badgeDescription;

  protected select(page: CpuiViewStackPage): void {
    this.stack().select(page);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const pages = this.pages();
    const current = pages.findIndex((p) => this.tabId(p) === (event.target as HTMLElement).id);
    if (current < 0) return;
    const focusTab = (page: CpuiViewStackPage) => ({
      focus: () => this.hostEl.querySelector<HTMLElement>(`#${this.tabId(page)}`)?.focus(),
    });
    const manager = new FocusKeyManager(pages.map(focusTab))
      .withWrap()
      .withHomeAndEnd()
      .withVerticalOrientation(true)
      .withHorizontalOrientation(this.dir.value);
    manager.updateActiveItem(current);
    manager.onKeydown(event);
    const next = manager.activeItemIndex;
    manager.destroy();
    if (next !== null && next !== current) this.select(pages[next]!);
  }
}

/**
 * GTK's stack switcher (GtkStackSwitcher) for an `cpui-view-stack`: a row of
 * linked buttons, one per visible page, showing the page's icon if it has one
 * (the title becomes its name and tooltip) or else its title. A page that
 * needs attention gets a dot. For switching inside content; libadwaita's
 * `cpui-inline-view-switcher` is the toggle-group-styled alternative.
 *
 * ```html
 * <cpui-stack-switcher [stack]="stack" aria-label="Sections" />
 * ```
 *
 * APG Tabs, as the other view switchers.
 */
@Component({
  selector: 'cpui-stack-switcher',
  exportAs: 'cpuiStackSwitcher',
  imports: [CpuiButton, CpuiIcon],
  template: `
    @for (page of pages(); track page) {
      <button cpui-button type="button" role="tab" class="cpui-stack-switcher-button"
              [id]="tabId(page)"
              [class.needs-attention]="page.needsAttention()"
              [attr.aria-selected]="isSelected(page) ? 'true' : 'false'"
              [attr.aria-controls]="page.id"
              [attr.aria-label]="page.iconName() ? page.title() : null"
              [attr.title]="page.iconName() ? page.title() : null"
              [attr.aria-describedby]="description(page) ? tabId(page) + '-description' : null"
              [attr.tabindex]="isSelected(page) ? 0 : -1"
              (click)="select(page)">
        @if (page.iconName(); as icon) {
          <cpui-icon class="image" [name]="icon" />
        } @else {
          <span class="label">{{ page.title() }}</span>
        }
        @if (description(page); as text) {
          <span hidden [id]="tabId(page) + '-description'">{{ text }}</span>
        }
      </button>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-stack-switcher linked',
    role: 'tablist',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CpuiStackSwitcher extends CpuiViewSwitcherBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiViewStackStyles);
}

/** CpuiViewSwitcherPolicy: `wide` (icon beside label) or `narrow` (icon above label). */
export type ViewSwitcherPolicy = 'wide' | 'narrow';

/**
 * Tabs for an `cpui-view-stack` (CpuiViewSwitcher): one flat toggle per visible
 * page with its icon, title and badge. Usually the title widget of a header
 * bar (`policy="wide"`), or in an `cpui-view-switcher-bar` (narrow).
 *
 * ```html
 * <cpui-view-switcher [stack]="stack" policy="wide" aria-label="Chart" />
 * ```
 *
 * A tablist (APG Tabs): Tab reaches the selected page's tab; arrows / Home /
 * End move and switch. Give it a label.
 */
@Component({
  selector: 'cpui-view-switcher',
  exportAs: 'cpuiViewSwitcher',
  imports: [CpuiIndicatorBin],
  template: `
    @for (page of pages(); track page) {
      <button type="button" role="tab" class="cpui-view-switcher-button"
              [id]="tabId(page)"
              [attr.aria-selected]="isSelected(page) ? 'true' : 'false'"
              [attr.aria-controls]="page.id"
              [attr.aria-describedby]="description(page) ? tabId(page) + '-description' : null"
              [attr.tabindex]="isSelected(page) ? 0 : -1"
              (click)="select(page)">
        <span class="box" [class.wide]="policy() === 'wide'" [class.narrow]="policy() === 'narrow'">
          <cpui-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
                             [needsAttention]="page.needsAttention()" />
          <span class="label" [attr.title]="page.title()">{{ page.title() }}</span>
        </span>
        @if (description(page); as text) {
          <span hidden [id]="tabId(page) + '-description'">{{ text }}</span>
        }
      </button>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-view-switcher',
    role: 'tablist',
    '[class.wide]': 'policy() === "wide"',
    '[class.narrow]': 'policy() === "narrow"',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CpuiViewSwitcher extends CpuiViewSwitcherBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiViewStackStyles);
  /** Icon beside (`wide`) or above (`narrow`) the label (CpuiViewSwitcher:policy). */
  readonly policy = input<ViewSwitcherPolicy>('narrow');
}

/**
 * A bottom bar with a narrow `cpui-view-switcher` (CpuiViewSwitcherBar), for
 * narrow windows: reveal it at a breakpoint and hide the wide switcher in the
 * header bar. It stays hidden with fewer than two pages.
 *
 * ```html
 * <cpui-view-switcher-bar [stack]="stack" [revealed]="narrow()" aria-label="Chart" />
 * ```
 */
@Component({
  selector: 'cpui-view-switcher-bar',
  exportAs: 'cpuiViewSwitcherBar',
  imports: [CpuiViewSwitcher],
  template: `
    <div class="box">
      <cpui-view-switcher [stack]="stack()" policy="narrow" [attr.aria-label]="ariaLabel() || null" />
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-view-switcher-bar',
    '[hidden]': '!shown()',
  },
})
export class CpuiViewSwitcherBar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiViewStackStyles);
  /** The stack to switch (CpuiViewSwitcherBar:stack). */
  readonly stack = input.required<CpuiViewStack>();
  /** Whether the bar is shown (CpuiViewSwitcherBar:reveal). */
  readonly revealed = input(false, { transform: booleanAttribute });
  /** Accessible name of the tab list. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  /** Shown only when revealed and there is something to switch between (update_bar_revealed). */
  protected readonly shown = computed(() => this.revealed() && this.stack().visiblePages().length > 1);
}

/** CpuiInlineViewSwitcherDisplayMode. */
export type InlineViewSwitcherDisplayMode = 'labels' | 'icons' | 'both';

/**
 * A view switcher that looks like a toggle group (CpuiInlineViewSwitcher), for
 * switching inside content, e.g. above a card. `flat` and `round` as on the
 * toggle group.
 *
 * ```html
 * <cpui-inline-view-switcher [stack]="stack" displayMode="both" aria-label="Range" />
 * ```
 */
@Component({
  selector: 'cpui-inline-view-switcher',
  exportAs: 'cpuiInlineViewSwitcher',
  imports: [CpuiIndicatorBin],
  template: `
    @for (page of pages(); track page) {
      <button type="button" role="tab" class="cpui-inline-view-switcher-toggle"
              [id]="tabId(page)"
              [attr.aria-selected]="isSelected(page) ? 'true' : 'false'"
              [attr.aria-controls]="page.id"
              [attr.aria-label]="displayMode() === 'icons' ? iconsLabel(page) : null"
              [attr.title]="displayMode() === 'icons' ? page.title() : null"
              [attr.aria-describedby]="description(page) ? tabId(page) + '-description' : null"
              [attr.tabindex]="isSelected(page) ? 0 : -1"
              (click)="select(page)">
        <span class="box">
          @switch (displayMode()) {
            @case ('icons') {
              <cpui-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
                                 [needsAttention]="page.needsAttention()" />
            }
            @case ('labels') {
              <span class="label-bin">
                <span class="label" [attr.title]="page.title()">{{ page.title() }}</span>
                <cpui-indicator-bin [badgeNumber]="page.badgeNumber()" [needsAttention]="page.needsAttention()" />
              </span>
            }
            @default {
              <cpui-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
                                 [needsAttention]="page.needsAttention()" />
              <span class="label" [attr.title]="page.title()">{{ page.title() }}</span>
            }
          }
        </span>
        @if (description(page); as text) {
          <span hidden [id]="tabId(page) + '-description'">{{ text }}</span>
        }
      </button>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-inline-view-switcher',
    role: 'tablist',
    '[class.labels]': 'displayMode() === "labels"',
    '[class.icons]': 'displayMode() === "icons"',
    '[class.both]': 'displayMode() === "both"',
    '[class.homogeneous]': 'homogeneous()',
    '[class.flat]': 'flat()',
    '[class.round]': 'round()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CpuiInlineViewSwitcher extends CpuiViewSwitcherBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiViewStackStyles);
  /** Labels, icons (titles become tooltips and names) or both (CpuiInlineViewSwitcher:display-mode). */
  readonly displayMode = input<InlineViewSwitcherDisplayMode>('labels');
  /** Same width for every toggle (CpuiInlineViewSwitcher:homogeneous). */
  readonly homogeneous = input(false, { transform: booleanAttribute });
  /** `.flat` on the toggle group. */
  readonly flat = input(false, { transform: booleanAttribute });
  /** `.round` on the toggle group. */
  readonly round = input(false, { transform: booleanAttribute });

  /** Icons only: named by the title, plus the badge text that is visible (WCAG 2.5.3). */
  protected iconsLabel(page: CpuiViewStackPage): string {
    return `${page.title()} ${badgeLabel(page.badgeNumber())}`.trim();
  }
}

interface SwitcherSection {
  title: string;
  pages: CpuiViewStackPage[];
}

/**
 * An `cpui-sidebar` that switches an `cpui-view-stack` (CpuiViewSwitcherSidebar):
 * one item per visible page, with its badge; sections start at pages with
 * `startsSection` (titled by `sectionTitle`).
 *
 * ```html
 * <cpui-view-switcher-sidebar [stack]="stack" aria-label="Chart" (activated)="split.showContentState.set(true)" />
 * ```
 */
@Component({
  selector: 'cpui-view-switcher-sidebar',
  exportAs: 'cpuiViewSwitcherSidebar',
  imports: [
    CpuiSidebar,
    CpuiSidebarSection,
    CpuiSidebarItem,
    CpuiSidebarItemSuffix,
    CpuiSidebarPrefix,
    CpuiSidebarSuffix,
    CpuiSidebarPlaceholder,
  ],
  template: `
    <cpui-sidebar [aria-label]="ariaLabel()" [mode]="mode()" [filter]="filter()"
                 [selected]="selectedIndex()" (selectedChange)="onSelected($event)" (activated)="activated.emit()">
      <div cpuiSidebarPrefix class="prefix-bin"><ng-content select="[cpuiSidebarPrefix]" /></div>
      @for (section of sections(); track $index) {
        <cpui-sidebar-section [title]="section.title">
          @for (page of section.pages; track page) {
            <cpui-sidebar-item [title]="page.title()" [iconName]="page.iconName()">
              @if (page.badgeNumber() > 0 || page.needsAttention()) {
                <ng-template cpuiSidebarItemSuffix>
                  <span class="indicator" [class.dot]="page.badgeNumber() === 0"
                        [class.needs-attention]="page.needsAttention()">
                    @if (page.badgeNumber() > 0) {
                      <span class="label numeric" aria-hidden="true">{{ badgeLabel(page.badgeNumber()) }}</span>
                    }
                  </span>
                  <span class="visually-hidden">{{ description(page) }}</span>
                </ng-template>
              }
            </cpui-sidebar-item>
          }
        </cpui-sidebar-section>
      }
      <div cpuiSidebarSuffix class="suffix-bin"><ng-content select="[cpuiSidebarSuffix]" /></div>
      <div cpuiSidebarPlaceholder class="placeholder-bin"><ng-content select="[cpuiSidebarPlaceholder]" /></div>
    </cpui-sidebar>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-view-switcher-sidebar' },
})
export class CpuiViewSwitcherSidebar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiViewStackStyles);
  /** The stack to switch (CpuiViewSwitcherSidebar:stack). */
  readonly stack = input.required<CpuiViewStack>();
  /** Sidebar or page of boxed lists (CpuiViewSwitcherSidebar:mode). */
  readonly mode = input<SidebarMode>('sidebar');
  /** Shows only the items this returns true for (CpuiViewSwitcherSidebar:filter). */
  readonly filter = input<((item: CpuiSidebarItem) => boolean) | null>(null);
  /** Accessible name of the item list. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** An item was activated (CpuiViewSwitcherSidebar::activated), e.g. to show the content of a split view. */
  readonly activated = output<void>();

  protected readonly badgeLabel = badgeLabel;
  protected readonly description = badgeDescription;

  private readonly pages = computed(() => this.stack().visiblePages());

  protected readonly sections = computed<SwitcherSection[]>(() => {
    const sections: SwitcherSection[] = [];
    for (const page of this.pages()) {
      const last = sections.at(-1);
      if (!last || page.startsSection()) sections.push({ title: page.startsSection() ? page.sectionTitle() : '', pages: [page] });
      else last.pages.push(page);
    }
    return sections;
  });

  protected readonly selectedIndex = computed(() => {
    const visible = this.stack().visiblePage();
    return visible ? this.pages().indexOf(visible) : -1;
  });

  protected onSelected(index: number): void {
    const page = this.pages()[index];
    if (page) this.stack().select(page);
  }
}
