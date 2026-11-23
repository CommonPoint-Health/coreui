// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-view-switcher.c, adw-view-switcher-button.c, adw-view-switcher-bar.c,
// adw-inline-view-switcher.c, adw-view-switcher-sidebar.c and adw-indicator-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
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
import { Directionality } from '@angular/cdk/bidi';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import {
  AdwSidebar,
  AdwSidebarItem,
  AdwSidebarItemSuffix,
  AdwSidebarPlaceholder,
  AdwSidebarPrefix,
  AdwSidebarSection,
  AdwSidebarSuffix,
  type SidebarMode,
} from 'adwaita-clinical/sidebar';
import { AdwViewStack, type AdwViewStackPage } from './view-stack';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

// adw-indicator-bin.c update_description
const NEEDS_ATTENTION = $localize`:@@adw.view-switcher.needs-attention:Attention requested.`;
const BADGE_MANY = $localize`:@@adw.view-switcher.badge-many:Has a badge: more than 999.`;
const badgeText = (n: number) => $localize`:@@adw.view-switcher.badge:Has a badge: ${n}:count:.`;

/** The text on a badge (adw-indicator-bin.c get_badge_text): "999+" above 999, "" for 0. */
export function badgeLabel(n: number): string {
  return n > 999 ? '999+' : n > 0 ? String(n) : '';
}

/** What a screen reader hears about a page's badge (AdwIndicatorBin:description). Internal. */
export function badgeDescription(page: AdwViewStackPage): string {
  const n = page.badgeNumber();
  const badge = n > 999 ? BADGE_MANY : n > 0 ? badgeText(n) : '';
  const attention = page.needsAttention() ? NEEDS_ATTENTION : '';
  return [badge, attention].filter(Boolean).join(' ');
}

/**
 * An icon with a dot or number badge at its top end corner (AdwIndicatorBin).
 * Decorative: the badge is described on the control that holds it. Internal.
 */
@Component({
  selector: 'adw-indicator-bin',
  imports: [AdwIcon],
  template: `
    @if (iconName(); as icon) {
      <adw-icon [name]="icon" />
    }
    @if (shown()) {
      <span class="indicator" aria-hidden="true">
        @if (label()) {
          <span class="label numeric">{{ label() }}</span>
        }
      </span>
    }
  `,
  // Its own styles too: the tab button uses it without a switcher (Angular adds a stylesheet once).
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-indicator-bin',
    '[class.badge]': '!!label()',
    // A badge wider than twice the child is centred on it (adw_indicator_bin_size_allocate).
    '[class.centered]': 'label().length >= 4',
    '[class.needs-attention]': 'needsAttention()',
  },
})
export class AdwIndicatorBin {
  readonly iconName = input<IconName | null>(null);
  readonly badgeNumber = input(0);
  readonly needsAttention = input(false);
  protected readonly label = computed(() => badgeLabel(this.badgeNumber()));
  protected readonly shown = computed(() => this.needsAttention() || this.badgeNumber() > 0);
}

/**
 * The tab behaviour the view switchers share (APG Tabs, automatic
 * activation): one tab stop, the selected tab; Left / Right (mirrored in RTL)
 * and Home / End move and select. Internal.
 */
@Directive()
export abstract class AdwViewSwitcherBase {
  private readonly dir = inject(Directionality, { optional: true });
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly baseId = uniqueId('adw-view-switcher');

  /** The stack whose pages this switcher shows (AdwViewSwitcher:stack). */
  readonly stack = input.required<AdwViewStack>();

  protected readonly pages = computed(() => this.stack().visiblePages());

  protected tabId(page: AdwViewStackPage): string {
    return `${this.baseId}-${page.id}`;
  }

  protected isSelected(page: AdwViewStackPage): boolean {
    return this.stack().visiblePage() === page;
  }

  protected description = badgeDescription;

  protected select(page: AdwViewStackPage): void {
    this.stack().select(page);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const pages = this.pages();
    const current = pages.findIndex((p) => this.tabId(p) === (event.target as HTMLElement).id);
    if (current < 0) return;
    const rtl = this.dir?.value === 'rtl';
    const step: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      ArrowDown: 1,
      ArrowUp: -1,
    };
    let next: number;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = pages.length - 1;
    else if (step[event.key] !== undefined) next = (current + step[event.key]! + pages.length) % pages.length;
    else return;
    event.preventDefault();
    const page = pages[next]!;
    this.select(page);
    this.hostEl.querySelector<HTMLElement>(`#${this.tabId(page)}`)?.focus();
  }
}

/**
 * GTK's stack switcher (GtkStackSwitcher) for an `adw-view-stack`: a row of
 * linked buttons, one per visible page, showing the page's icon if it has one
 * (the title becomes its name and tooltip) or else its title. A page that
 * needs attention gets a dot. For switching inside content; libadwaita's
 * `adw-inline-view-switcher` is the toggle-group-styled alternative.
 *
 * ```html
 * <adw-stack-switcher [stack]="stack" aria-label="Sections" />
 * ```
 *
 * APG Tabs, as the other view switchers.
 */
@Component({
  selector: 'adw-stack-switcher',
  exportAs: 'adwStackSwitcher',
  imports: [AdwButton, AdwIcon],
  template: `
    @for (page of pages(); track page) {
      <button adw-button type="button" role="tab" class="adw-stack-switcher-button"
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
          <adw-icon class="image" [name]="icon" />
        } @else {
          <span class="label">{{ page.title() }}</span>
        }
        @if (description(page); as text) {
          <span hidden [id]="tabId(page) + '-description'">{{ text }}</span>
        }
      </button>
    }
  `,
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-stack-switcher linked',
    role: 'tablist',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwStackSwitcher extends AdwViewSwitcherBase {}

/** AdwViewSwitcherPolicy: `wide` (icon beside label) or `narrow` (icon above label). */
export type ViewSwitcherPolicy = 'wide' | 'narrow';

/**
 * Tabs for an `adw-view-stack` (AdwViewSwitcher): one flat toggle per visible
 * page with its icon, title and badge. Usually the title widget of a header
 * bar (`policy="wide"`), or in an `adw-view-switcher-bar` (narrow).
 *
 * ```html
 * <adw-view-switcher [stack]="stack" policy="wide" aria-label="Chart" />
 * ```
 *
 * A tablist (APG Tabs): Tab reaches the selected page's tab; arrows / Home /
 * End move and switch. Give it a label.
 */
@Component({
  selector: 'adw-view-switcher',
  exportAs: 'adwViewSwitcher',
  imports: [AdwIndicatorBin],
  template: `
    @for (page of pages(); track page) {
      <button type="button" role="tab" class="adw-view-switcher-button"
              [id]="tabId(page)"
              [attr.aria-selected]="isSelected(page) ? 'true' : 'false'"
              [attr.aria-controls]="page.id"
              [attr.aria-describedby]="description(page) ? tabId(page) + '-description' : null"
              [attr.tabindex]="isSelected(page) ? 0 : -1"
              (click)="select(page)">
        <span class="box" [class.wide]="policy() === 'wide'" [class.narrow]="policy() === 'narrow'">
          <adw-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
                             [needsAttention]="page.needsAttention()" />
          <span class="label" [attr.title]="page.title()">{{ page.title() }}</span>
        </span>
        @if (description(page); as text) {
          <span hidden [id]="tabId(page) + '-description'">{{ text }}</span>
        }
      </button>
    }
  `,
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-view-switcher',
    role: 'tablist',
    '[class.wide]': 'policy() === "wide"',
    '[class.narrow]': 'policy() === "narrow"',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwViewSwitcher extends AdwViewSwitcherBase {
  /** Icon beside (`wide`) or above (`narrow`) the label (AdwViewSwitcher:policy). */
  readonly policy = input<ViewSwitcherPolicy>('narrow');
}

/**
 * A bottom bar with a narrow `adw-view-switcher` (AdwViewSwitcherBar), for
 * narrow windows: reveal it at a breakpoint and hide the wide switcher in the
 * header bar. It stays hidden with fewer than two pages.
 *
 * ```html
 * <adw-view-switcher-bar [stack]="stack" [reveal]="narrow()" aria-label="Chart" />
 * ```
 */
@Component({
  selector: 'adw-view-switcher-bar',
  exportAs: 'adwViewSwitcherBar',
  imports: [AdwViewSwitcher],
  template: `
    <div class="box">
      <adw-view-switcher [stack]="stack()" policy="narrow" [attr.aria-label]="label() || null" />
    </div>
  `,
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-view-switcher-bar',
    '[hidden]': '!revealed()',
  },
})
export class AdwViewSwitcherBar {
  /** The stack to switch (AdwViewSwitcherBar:stack). */
  readonly stack = input.required<AdwViewStack>();
  /** Whether the bar is shown (AdwViewSwitcherBar:reveal). */
  readonly reveal = input(false, { transform: booleanAttribute });
  /** Accessible name of the tab list. */
  readonly label = input<string>('', { alias: 'aria-label' });

  /** Shown only when revealed and there is something to switch between (update_bar_revealed). */
  readonly revealed = computed(() => this.reveal() && this.stack().visiblePages().length > 1);
}

/** AdwInlineViewSwitcherDisplayMode. */
export type InlineViewSwitcherDisplayMode = 'labels' | 'icons' | 'both';

/**
 * A view switcher that looks like a toggle group (AdwInlineViewSwitcher), for
 * switching inside content, e.g. above a card. `flat` and `round` as on the
 * toggle group.
 *
 * ```html
 * <adw-inline-view-switcher [stack]="stack" displayMode="both" aria-label="Range" />
 * ```
 */
@Component({
  selector: 'adw-inline-view-switcher',
  exportAs: 'adwInlineViewSwitcher',
  imports: [AdwIndicatorBin],
  template: `
    @for (page of pages(); track page) {
      <button type="button" role="tab" class="adw-inline-view-switcher-toggle"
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
              <adw-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
                                 [needsAttention]="page.needsAttention()" />
            }
            @case ('labels') {
              <span class="label-bin">
                <span class="label" [attr.title]="page.title()">{{ page.title() }}</span>
                <adw-indicator-bin [badgeNumber]="page.badgeNumber()" [needsAttention]="page.needsAttention()" />
              </span>
            }
            @default {
              <adw-indicator-bin [iconName]="page.iconName()" [badgeNumber]="page.badgeNumber()"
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
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-inline-view-switcher',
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
export class AdwInlineViewSwitcher extends AdwViewSwitcherBase {
  /** Labels, icons (titles become tooltips and names) or both (AdwInlineViewSwitcher:display-mode). */
  readonly displayMode = input<InlineViewSwitcherDisplayMode>('labels');
  /** Same width for every toggle (AdwInlineViewSwitcher:homogeneous). */
  readonly homogeneous = input(false, { transform: booleanAttribute });
  /** `.flat` on the toggle group. */
  readonly flat = input(false, { transform: booleanAttribute });
  /** `.round` on the toggle group. */
  readonly round = input(false, { transform: booleanAttribute });

  /** Icons only: named by the title, plus the badge text that is visible (WCAG 2.5.3). */
  protected iconsLabel(page: AdwViewStackPage): string {
    return `${page.title()} ${badgeLabel(page.badgeNumber())}`.trim();
  }
}

interface SwitcherSection {
  title: string;
  pages: AdwViewStackPage[];
}

/**
 * An `adw-sidebar` that switches an `adw-view-stack` (AdwViewSwitcherSidebar):
 * one item per visible page, with its badge; sections start at pages with
 * `startsSection` (titled by `sectionTitle`).
 *
 * ```html
 * <adw-view-switcher-sidebar [stack]="stack" label="Chart" (activated)="split.showContent.set(true)" />
 * ```
 */
@Component({
  selector: 'adw-view-switcher-sidebar',
  exportAs: 'adwViewSwitcherSidebar',
  imports: [
    AdwSidebar,
    AdwSidebarSection,
    AdwSidebarItem,
    AdwSidebarItemSuffix,
    AdwSidebarPrefix,
    AdwSidebarSuffix,
    AdwSidebarPlaceholder,
  ],
  template: `
    <adw-sidebar [label]="label()" [mode]="mode()" [filter]="filter()"
                 [selected]="selectedIndex()" (selectedChange)="onSelected($event)" (activated)="activated.emit()">
      <div adwSidebarPrefix class="prefix-bin"><ng-content select="[adwSidebarPrefix]" /></div>
      @for (section of sections(); track $index) {
        <adw-sidebar-section [title]="section.title">
          @for (page of section.pages; track page) {
            <adw-sidebar-item [title]="page.title()" [iconName]="page.iconName()">
              @if (page.badgeNumber() > 0 || page.needsAttention()) {
                <ng-template adwSidebarItemSuffix>
                  <span class="indicator" [class.dot]="page.badgeNumber() === 0"
                        [class.needs-attention]="page.needsAttention()">
                    @if (page.badgeNumber() > 0) {
                      <span class="label numeric" aria-hidden="true">{{ badgeLabel(page.badgeNumber()) }}</span>
                    }
                  </span>
                  <span class="visually-hidden">{{ description(page) }}</span>
                </ng-template>
              }
            </adw-sidebar-item>
          }
        </adw-sidebar-section>
      }
      <div adwSidebarSuffix class="suffix-bin"><ng-content select="[adwSidebarSuffix]" /></div>
      <div adwSidebarPlaceholder class="placeholder-bin"><ng-content select="[adwSidebarPlaceholder]" /></div>
    </adw-sidebar>
  `,
  styleUrl: './view-stack.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-view-switcher-sidebar' },
})
export class AdwViewSwitcherSidebar {
  /** The stack to switch (AdwViewSwitcherSidebar:stack). */
  readonly stack = input.required<AdwViewStack>();
  /** Sidebar or page of boxed lists (AdwViewSwitcherSidebar:mode). */
  readonly mode = input<SidebarMode>('sidebar');
  /** Shows only the items this returns true for (AdwViewSwitcherSidebar:filter). */
  readonly filter = input<((item: AdwSidebarItem) => boolean) | null>(null);
  /** Accessible name of the item list. */
  readonly label = input<string>('');
  /** An item was activated (AdwViewSwitcherSidebar::activated), e.g. to show the content of a split view. */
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
